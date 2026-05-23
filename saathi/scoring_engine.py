"""
Saathi - Scoring & Intelligence Engine
Computes:
  1. Political Priority Score (PPS) for each contact
  2. Issue clusters with velocity (acceleration of grievances)
  3. Emerging leader scores
  4. Coverage gaps by mandal
  5. Reciprocity debt
"""
import json
import math
from pathlib import Path
from datetime import datetime, timedelta
from collections import defaultdict, Counter

# Tunable weights — these go in the production system as MP-configurable settings.
# Governance-mode defaults (issue/grievance-heavy):
WEIGHTS = {
    "influence":          0.18,
    "decay":              0.20,   # urgency from relationship staleness
    "trigger":            0.15,   # life events, recent activity
    "reciprocity_debt":   0.12,   # unacknowledged favors
    "strategic_value":    0.10,   # community/geography rep
    "issue_velocity":     0.18,   # governance mode pumps this up
    "affinity_bonus":     0.07,   # supportive contacts get slight boost
}
# Penalty applied separately
RECENT_TOUCH_PENALTY_WEIGHT = 0.25

# Tier-based decay half-lives (days)
TIER_HALFLIFE = {"T1": 14, "T2": 30, "T3": 90}
# Tier-based cooldowns (days within which to suppress repeats)
TIER_COOLDOWN = {"T1": 5, "T2": 10, "T3": 21}


def days_between(d1_iso, d2=None):
    d1 = datetime.fromisoformat(d1_iso)
    d2 = d2 or datetime.now()
    return (d2 - d1).total_seconds() / 86400.0


def score_influence(contact):
    """log(reach) × role multiplier, normalized to 0-1."""
    reach = contact["estimated_reach"]
    mult = contact["role_multiplier"]
    raw = math.log(reach + 1) * mult
    # Normalize: log(3000) × 2.2 ≈ 17.6 is the practical max
    return min(raw / 17.6, 1.0)


def score_decay(contact):
    """How urgent is reaching out — based on days since last contact relative to tier halflife."""
    days = days_between(contact["last_contact_date"])
    halflife = TIER_HALFLIFE[contact["tier"]]
    # 1 - exp(-days/halflife) → grows from 0 toward 1 as days pass
    return 1 - math.exp(-days / halflife)


def score_trigger(contact, interactions, grievances):
    """Boost if something recent happened — a grievance in their mandal, recent interaction needing follow-up."""
    score = 0.0
    
    # Grievance in their mandal in last 7 days?
    recent_local_grievances = [
        g for g in grievances
        if g["mandal"] == contact["mandal"]
        and days_between(g["date"]) <= 7
    ]
    if recent_local_grievances:
        score += min(len(recent_local_grievances) * 0.15, 0.5)
    
    # Linked directly to a recent grievance?
    direct_link = [
        g for g in grievances
        if g.get("linked_contact_id") == contact["id"]
        and days_between(g["date"]) <= 14
    ]
    if direct_link:
        score += 0.3
    
    # Recent interaction with follow_up_needed outcome?
    recent_followups = [
        i for i in interactions
        if i["contact_id"] == contact["id"]
        and i["outcome"] == "follow_up_needed"
        and days_between(i["date"]) <= 21
    ]
    if recent_followups:
        score += 0.4
    
    return min(score, 1.0)


def score_reciprocity_debt(contact, reciprocity):
    """Unacknowledged favors the contact did for the MP. Ages — older debt = worse."""
    debts = [
        r for r in reciprocity
        if r["contact_id"] == contact["id"]
        and r["direction"] == "to_mp"
        and not r["acknowledged"]
    ]
    if not debts:
        return 0.0
    # Weight by age — older debt is more urgent to acknowledge
    total = 0
    for d in debts:
        age = days_between(d["date"])
        # Age weight: 0.5 fresh → 1.0 after 60 days, capped
        age_weight = min(0.5 + (age / 120.0), 1.0)
        total += age_weight
    return min(total / 2.0, 1.0)  # 2 unacknowledged debts saturates


def score_strategic_value(contact, all_contacts, all_interactions):
    """
    Is this contact in an under-covered mandal? Are they representing an under-represented community
    in the MP's recent engagement?
    """
    # How recently has the MP engaged with this mandal at all?
    mandal_contacts = [c for c in all_contacts if c["mandal"] == contact["mandal"]]
    mandal_contact_ids = {c["id"] for c in mandal_contacts}
    mandal_interactions = [
        i for i in all_interactions
        if i["contact_id"] in mandal_contact_ids
    ]
    if not mandal_interactions:
        recency_score = 1.0
    else:
        most_recent_days = min(days_between(i["date"]) for i in mandal_interactions)
        # Score rises as days-since-last-touch grows
        recency_score = min(most_recent_days / 60.0, 1.0)
    
    # Community representation: has the MP engaged this community recently?
    community_contacts = [c for c in all_contacts if c["community"] == contact["community"]]
    community_contact_ids = {c["id"] for c in community_contacts}
    community_interactions = [
        i for i in all_interactions
        if i["contact_id"] in community_contact_ids
        and days_between(i["date"]) <= 30
    ]
    # If many recent community interactions, this contact is less strategically novel
    community_freshness = max(0, 1.0 - len(community_interactions) / 30.0)
    
    return 0.6 * recency_score + 0.4 * community_freshness


def score_issue_velocity_for_contact(contact, issue_velocities):
    """Score based on max velocity of issues in this contact's mandal."""
    mandal_issues = [v for v in issue_velocities if v["mandal"] == contact["mandal"]]
    if not mandal_issues:
        return 0.0
    return max(v["velocity_score"] for v in mandal_issues)


def score_affinity(contact):
    """Small boost for supportive contacts, slight pull on opposition."""
    return {"supportive": 1.0, "neutral": 0.5, "opposition": 0.2}[contact["affinity"]]


def recent_touch_penalty(contact, interactions):
    """If contacted within tier cooldown, dampen score."""
    cooldown = TIER_COOLDOWN[contact["tier"]]
    recent = [
        i for i in interactions
        if i["contact_id"] == contact["id"]
        and days_between(i["date"]) <= cooldown
    ]
    if not recent:
        return 0.0
    # The more recent, the heavier the penalty
    days_since_most_recent = min(days_between(i["date"]) for i in recent)
    # Linear penalty: 1.0 if touched today, decays to 0 at cooldown days
    return max(0, 1.0 - (days_since_most_recent / cooldown))


def compute_issue_velocities(grievances):
    """
    For each (issue_type, mandal) cluster, compute:
    - count (last 14 days)
    - velocity: (last 7 days count) vs (prior 7 days count) → acceleration
    - sentiment proxy: severity mix
    """
    clusters = defaultdict(list)
    for g in grievances:
        key = (g["issue_type"], g["mandal"])
        clusters[key].append(g)
    
    velocities = []
    for (issue, mandal), gs in clusters.items():
        last_7 = [g for g in gs if days_between(g["date"]) <= 7]
        prior_7 = [g for g in gs if 7 < days_between(g["date"]) <= 14]
        all_14 = last_7 + prior_7
        
        if not all_14:
            continue
        
        prior_count = max(len(prior_7), 1)
        velocity_raw = (len(last_7) - len(prior_7)) / prior_count
        # Normalize to 0-1
        velocity_score = max(0, min(velocity_raw / 2.0 + 0.3, 1.0))  # baseline 0.3 even if stable
        
        # Severity mix
        high_severity = sum(1 for g in all_14 if g["severity"] == "high")
        severity_score = high_severity / max(len(all_14), 1)
        
        # Status: % unresolved
        unresolved = sum(1 for g in all_14 if g["status"] != "resolved")
        unresolved_ratio = unresolved / len(all_14)
        
        # Overall heat: weighted combo
        heat = 0.45 * velocity_score + 0.30 * severity_score + 0.25 * unresolved_ratio
        
        # Trend direction
        if velocity_raw > 0.3:
            trend = "rising"
        elif velocity_raw > -0.2:
            trend = "stable"
        else:
            trend = "cooling"
        
        # Assembly segment
        assembly_segment = gs[0]["assembly_segment"]
        
        velocities.append({
            "issue": issue,
            "mandal": mandal,
            "assembly_segment": assembly_segment,
            "total_count_14d": len(all_14),
            "count_last_7d": len(last_7),
            "count_prior_7d": len(prior_7),
            "velocity_raw": velocity_raw,
            "velocity_score": velocity_score,
            "severity_score": severity_score,
            "unresolved_ratio": unresolved_ratio,
            "heat": heat,
            "trend": trend,
        })
    
    velocities.sort(key=lambda v: v["heat"], reverse=True)
    return velocities


def score_emerging_leaders(contacts, signals, interactions):
    """Score non-T1 contacts based on emerging-leader signals + recent unprompted activity."""
    signal_count = Counter()
    for s in signals:
        signal_count[s["contact_id"]] += 1
    
    candidates = []
    for c in contacts:
        if c["tier"] == "T1":
            continue
        n_signals = signal_count.get(c["id"], 0)
        if n_signals == 0:
            continue
        
        # Recent interactions initiated BY the contact (not us) = bottom-up engagement
        bottom_up = [
            i for i in interactions
            if i["contact_id"] == c["id"]
            and i.get("initiated_by") == "contact"
            and days_between(i["date"]) <= 60
        ]
        
        emergence_score = n_signals * 0.25 + len(bottom_up) * 0.10
        emergence_score = min(emergence_score, 1.0)
        
        # Pull their specific signals
        their_signals = [s["signal"] for s in signals if s["contact_id"] == c["id"]]
        
        candidates.append({
            "contact_id": c["id"],
            "name": c["name"],
            "mandal": c["mandal"],
            "assembly_segment": c["assembly_segment"],
            "current_tier": c["tier"],
            "community": c["community"],
            "role": c["role"],
            "emergence_score": emergence_score,
            "signal_count": n_signals,
            "bottom_up_interactions": len(bottom_up),
            "signals": their_signals,
        })
    
    candidates.sort(key=lambda c: c["emergence_score"], reverse=True)
    return candidates


def compute_coverage(contacts, interactions):
    """For each mandal, compute: # contacts, days since last touch, coverage health."""
    mandal_data = defaultdict(lambda: {"contacts": 0, "last_touch_days": None, "interactions_30d": 0})
    
    contact_to_mandal = {c["id"]: c["mandal"] for c in contacts}
    
    for c in contacts:
        mandal_data[c["mandal"]]["contacts"] += 1
    
    for i in interactions:
        m = contact_to_mandal.get(i["contact_id"])
        if not m:
            continue
        d = days_between(i["date"])
        cur = mandal_data[m]["last_touch_days"]
        if cur is None or d < cur:
            mandal_data[m]["last_touch_days"] = d
        if d <= 30:
            mandal_data[m]["interactions_30d"] += 1
    
    coverage = []
    for mandal, info in mandal_data.items():
        last_touch = info["last_touch_days"]
        if last_touch is None:
            health = "critical"
            health_score = 0
        elif last_touch < 14:
            health = "healthy"
            health_score = 90
        elif last_touch < 30:
            health = "moderate"
            health_score = 65
        elif last_touch < 60:
            health = "warning"
            health_score = 40
        else:
            health = "critical"
            health_score = 15
        
        # Find assembly segment
        sample_contact = next((c for c in contacts if c["mandal"] == mandal), None)
        segment = sample_contact["assembly_segment"] if sample_contact else "Unknown"
        
        coverage.append({
            "mandal": mandal,
            "assembly_segment": segment,
            "contact_count": info["contacts"],
            "last_touch_days": round(last_touch, 1) if last_touch else None,
            "interactions_30d": info["interactions_30d"],
            "health": health,
            "health_score": health_score,
        })
    
    coverage.sort(key=lambda x: x["health_score"])
    return coverage


def score_all_contacts(data):
    """Compute PPS for every contact and return ranked list."""
    contacts = data["contacts"]
    interactions = data["interactions"]
    grievances = data["grievances"]
    reciprocity = data["reciprocity"]
    
    # Pre-compute issue velocities
    issue_velocities = compute_issue_velocities(grievances)
    
    # Build per-contact interactions index for speed
    inter_by_contact = defaultdict(list)
    for i in interactions:
        inter_by_contact[i["contact_id"]].append(i)
    
    reci_by_contact = defaultdict(list)
    for r in reciprocity:
        reci_by_contact[r["contact_id"]].append(r)
    
    scored = []
    for c in contacts:
        comp = {
            "influence":        score_influence(c),
            "decay":            score_decay(c),
            "trigger":          score_trigger(c, inter_by_contact[c["id"]], grievances),
            "reciprocity_debt": score_reciprocity_debt(c, reci_by_contact[c["id"]]),
            "strategic_value":  score_strategic_value(c, contacts, interactions),
            "issue_velocity":   score_issue_velocity_for_contact(c, issue_velocities),
            "affinity_bonus":   score_affinity(c),
        }
        
        pps_raw = sum(WEIGHTS[k] * v for k, v in comp.items())
        penalty = recent_touch_penalty(c, inter_by_contact[c["id"]]) * RECENT_TOUCH_PENALTY_WEIGHT
        pps_final = max(0, pps_raw - penalty)
        # Scale to 0-100
        pps_score = round(pps_final * 100, 1)
        
        # Identify the dominant driver (the top 2 components)
        sorted_comp = sorted(comp.items(), key=lambda x: WEIGHTS[x[0]] * x[1], reverse=True)
        top_drivers = [k for k, _ in sorted_comp[:2]]
        
        scored.append({
            **c,
            "pps_score": pps_score,
            "pps_components": {k: round(v, 3) for k, v in comp.items()},
            "penalty": round(penalty, 3),
            "top_drivers": top_drivers,
        })
    
    scored.sort(key=lambda x: x["pps_score"], reverse=True)
    return scored, issue_velocities


def generate_reason_template(contact, interactions, grievances, reciprocity):
    """
    Rule-based reason generator — fallback / pre-generated text for the 'why him, why today' card.
    The production version uses Claude; this guarantees a sensible default and works offline.
    """
    days_since = round(days_between(contact["last_contact_date"]))
    parts = []
    
    # Lead with the dominant driver
    drivers = contact.get("top_drivers", [])
    
    if "decay" in drivers and days_since > 30:
        parts.append(f"No contact in {days_since} days — {contact['tier']}-tier {contact['role'].lower()} should not go cold.")
    
    if "issue_velocity" in drivers:
        parts.append(f"Issues are rising in {contact['mandal']} — engaging now signals attentiveness.")
    
    if "reciprocity_debt" in drivers:
        unack = [r for r in reciprocity if r["contact_id"] == contact["id"] and not r["acknowledged"] and r["direction"] == "to_mp"]
        if unack:
            parts.append(f"Unacknowledged: {unack[0]['description'].lower()}.")
    
    if "strategic_value" in drivers:
        parts.append(f"{contact['mandal']} has had little engagement recently — coverage gap.")
    
    if "trigger" in drivers:
        recent_grievs = [g for g in grievances if g.get("linked_contact_id") == contact["id"] and days_between(g["date"]) <= 14]
        if recent_grievs:
            parts.append(f"Filed a grievance recently: {recent_grievs[0]['issue_type'].lower()}.")
    
    if not parts:
        parts.append(f"Routine touchpoint — {contact['tier']} contact in {contact['mandal']}, last touched {days_since} days ago.")
    
    # Action recommendation
    if contact["tier"] == "T1":
        action = "Recommend a 10-min phone call today."
    elif "in-person" in str(contact.get("preferred_mode", "")) or contact["estimated_reach"] > 800:
        action = "Recommend in-person visit this week."
    else:
        action = "Recommend a phone call or WhatsApp this week."
    
    return " ".join(parts) + " " + action


def build_dashboard_payload(data):
    """Main entry point — produces the JSON the React UI consumes."""
    scored, issue_velocities = score_all_contacts(data)
    
    # Today's brief: top 10
    todays_brief = scored[:10]
    
    # Attach a pre-generated reason for each top contact
    for c in todays_brief:
        c["ai_reason_template"] = generate_reason_template(
            c, data["interactions"], data["grievances"], data["reciprocity"]
        )
    
    # Issue radar: top issues by heat
    issue_radar = issue_velocities[:8]
    
    # Emerging leaders
    leaders = score_emerging_leaders(data["contacts"], data["emerging_signals"], data["interactions"])
    
    # Coverage
    coverage = compute_coverage(data["contacts"], data["interactions"])
    
    return {
        "metadata": data["metadata"],
        "geography": data["geography"],
        "all_contacts_scored": scored,
        "todays_brief": todays_brief,
        "issue_radar": issue_radar,
        "emerging_leaders": leaders,
        "coverage": coverage,
        "calendar": data["calendar"],
        "news_digest": data.get("news_digest", {"items": []}),
        "interactions": data["interactions"],
        "grievances": data["grievances"],
        "reciprocity": data["reciprocity"],
        "emerging_signals": data["emerging_signals"],
        "weights_used": WEIGHTS,
        "computed_at": datetime.now().isoformat(),
    }


if __name__ == "__main__":
    base_dir = Path(__file__).resolve().parent
    with open(base_dir / "data.json", encoding="utf-8") as f:
        data = json.load(f)
    
    payload = build_dashboard_payload(data)
    
    with open(base_dir / "dashboard.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)
    
    print("OK Dashboard payload generated\n")
    print("=== TODAY'S BRIEF (Top 10) ===")
    for i, c in enumerate(payload["todays_brief"], 1):
        print(f"{i:2d}. {c['name']:25s} | {c['tier']} | {c['mandal']:18s} | PPS: {c['pps_score']:5.1f} | drivers: {', '.join(c['top_drivers'])}")
    
    print("\n=== TOP ISSUES BY HEAT ===")
    for v in payload["issue_radar"][:5]:
        print(f"  - {v['issue']:32s} | {v['mandal']:18s} | heat: {v['heat']:.2f} | trend: {v['trend']}")
    
    print(f"\n=== EMERGING LEADERS ({len(payload['emerging_leaders'])}) ===")
    for l in payload["emerging_leaders"][:5]:
        print(f"  * {l['name']:25s} | {l['mandal']:18s} | score: {l['emergence_score']:.2f}")
    
    print(f"\n=== COVERAGE (worst 5) ===")
    for cv in payload["coverage"][:5]:
        last = f"{cv['last_touch_days']}d" if cv['last_touch_days'] else "never"
        print(f"  {cv['mandal']:18s} | {cv['health']:10s} | {cv['contact_count']:2d} contacts | last touch: {last}")
