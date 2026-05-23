"""
Saathi - Synthetic Data Generator
Generates realistic dummy data for Guntur Lok Sabha constituency.
- 100 contacts across 7 assembly segments and their mandals
- Telugu/AP names (fictional)
- Interaction history (last 6 months)
- Grievances (last 30 days, clustered by issue + geography)
- Reciprocity ledger entries
"""
import json
import random
from pathlib import Path
from datetime import datetime, timedelta

random.seed(42)

# Real geography of Guntur Lok Sabha constituency
GEOGRAPHY = {
    "Guntur East":   ["Guntur Urban-1", "Guntur Urban-2", "Pedakakani"],
    "Guntur West":   ["Guntur Urban-3", "Guntur Urban-4", "Phirangipuram"],
    "Mangalagiri":   ["Mangalagiri", "Tadepalli", "Duggirala"],
    "Ponnur":        ["Ponnur", "Karlapalem", "Tsundur"],
    "Tenali":        ["Tenali Urban", "Kollipara", "Vemuru"],
    "Prathipadu":    ["Prathipadu", "Edlapadu", "Nadendla"],
    "Tadikonda":     ["Tadikonda", "Medikonduru", "Sattenapalli"],
}

FIRST_NAMES_M = [
    "Ramesh", "Mohan", "Srinivas", "Venkatesh", "Suresh", "Praveen", "Naresh",
    "Kiran", "Anil", "Ravi", "Pavan", "Mahesh", "Rajesh", "Sudheer", "Bhaskar",
    "Chandra", "Krishna", "Vijay", "Prasad", "Subbarao", "Nageswara", "Hari",
    "Gopal", "Lakshmana", "Madhav", "Sambasiva", "Veera", "Pratap", "Yadav",
]
FIRST_NAMES_F = [
    "Lakshmi", "Sita", "Padma", "Saraswati", "Anitha", "Vani", "Sridevi",
    "Sujatha", "Kavitha", "Rajeswari", "Sailaja", "Indira", "Bhavani",
    "Aruna", "Madhavi", "Suneetha", "Vijaya", "Pavani", "Swarna",
]
LAST_NAMES = [
    "Reddy", "Naidu", "Rao", "Choudhary", "Yadav", "Kumar", "Gowda", "Sharma",
    "Patnaik", "Pillai", "Goud", "Setty", "Acharya", "Chowdary", "Babu",
    "Prasad", "Garu", "Murthy", "Sastry", "Varma",
]

# AP-realistic community mix (proportions reflect Guntur demographics roughly)
COMMUNITIES = (
    ["Kamma"] * 22 + ["Kapu"] * 18 + ["Reddy"] * 12 +
    ["BC-A"] * 10 + ["BC-B"] * 8 + ["BC-D"] * 6 +
    ["SC"] * 12 + ["ST"] * 4 + ["Muslim"] * 5 + ["Other"] * 3
)

ROLES = [
    ("Sarpanch", 2.0, 800, 1500),
    ("Booth Level Agent (BLA)", 1.8, 200, 500),
    ("Mandal Party President", 2.2, 1000, 3000),
    ("Cooperative Society Head", 1.6, 300, 700),
    ("Youth Wing Leader", 1.5, 200, 800),
    ("Women Wing Leader", 1.5, 200, 800),
    ("Local Journalist", 1.7, 500, 2000),
    ("Community Elder", 1.4, 150, 400),
    ("School/College Principal", 1.3, 100, 300),
    ("Businessman/Trader", 1.3, 100, 500),
    ("Doctor", 1.2, 100, 400),
    ("Advocate", 1.2, 80, 250),
    ("Religious Leader", 1.8, 300, 1200),
    ("Farmer Union Rep", 1.6, 400, 1000),
    ("NGO/Activist", 1.4, 150, 600),
    ("Citizen Activist", 1.1, 50, 200),
]

ISSUE_TYPES = [
    ("Drinking water shortage", 0.18, ["Pedakakani", "Tadepalli", "Phirangipuram", "Nadendla"]),
    ("YSR Pension delay", 0.14, ["Tenali Urban", "Vemuru", "Kollipara", "Edlapadu"]),
    ("Road repair / potholes", 0.12, ["Mangalagiri", "Duggirala", "Prathipadu"]),
    ("Ration card pending", 0.10, ["Guntur Urban-1", "Guntur Urban-3", "Sattenapalli"]),
    ("Crop insurance delay", 0.10, ["Tsundur", "Karlapalem", "Medikonduru"]),
    ("Power outages", 0.08, ["Tadikonda", "Ponnur", "Phirangipuram"]),
    ("Hospital/PHC issues", 0.07, ["Guntur Urban-2", "Tenali Urban", "Mangalagiri"]),
    ("Education / school issues", 0.06, ["Guntur Urban-4", "Pedakakani"]),
    ("Caste certificate delays", 0.05, ["Edlapadu", "Vemuru"]),
    ("Land records / pattadar", 0.05, ["Sattenapalli", "Medikonduru", "Kollipara"]),
    ("Drainage / sanitation", 0.05, ["Guntur Urban-1", "Guntur Urban-2", "Tenali Urban"]),
]

# Distribution of how recent grievances are (skewed toward last 14 days for "velocity" effect)
def random_recent_date(max_days_back, skew_recent=True):
    if skew_recent:
        # Beta distribution to skew toward recent dates
        days = int(random.betavariate(1, 3) * max_days_back)
    else:
        days = random.randint(0, max_days_back)
    return datetime.now() - timedelta(days=days)

def random_name():
    if random.random() < 0.78:  # roughly 22% women in political contacts (reality bias)
        first = random.choice(FIRST_NAMES_M)
        gender = "M"
    else:
        first = random.choice(FIRST_NAMES_F)
        gender = "F"
    last = random.choice(LAST_NAMES)
    return f"{first} {last}", gender

def make_contacts(n=100):
    contacts = []
    # Flatten geography for assignment
    flat_geo = [(seg, mand) for seg, mands in GEOGRAPHY.items() for mand in mands]
    
    for i in range(n):
        name, gender = random_name()
        seg, mandal = random.choice(flat_geo)
        community = random.choice(COMMUNITIES)
        role_name, role_mult, reach_min, reach_max = random.choice(ROLES)
        reach = random.randint(reach_min, reach_max)
        
        # Affinity: 60% supportive, 25% neutral, 15% opposed
        affinity_roll = random.random()
        if affinity_roll < 0.60:
            affinity = "supportive"
        elif affinity_roll < 0.85:
            affinity = "neutral"
        else:
            affinity = "opposition"
        
        # Tier assignment based on influence
        if reach > 800 or role_name in ["Mandal Party President", "Sarpanch", "Religious Leader"]:
            tier = "T1"
        elif reach > 300:
            tier = "T2"
        else:
            tier = "T3"
        
        # Last contact - varies by tier (T1 more recent on average)
        if tier == "T1":
            last_contact_days = random.randint(3, 80)
        elif tier == "T2":
            last_contact_days = random.randint(7, 150)
        else:
            last_contact_days = random.randint(15, 240)
        
        last_contact_date = datetime.now() - timedelta(days=last_contact_days)
        
        contacts.append({
            "id": f"C{i+1:03d}",
            "name": name,
            "gender": gender,
            "age": random.randint(28, 72),
            "assembly_segment": seg,
            "mandal": mandal,
            "community": community,
            "role": role_name,
            "role_multiplier": role_mult,
            "estimated_reach": reach,
            "affinity": affinity,
            "tier": tier,
            "last_contact_date": last_contact_date.isoformat(),
            "phone": f"+91 9{random.randint(100000000, 999999999)}",
        })
    
    return contacts

def make_interactions(contacts):
    """Generate interaction history - 2 to 12 interactions per contact over last 180 days."""
    interactions = []
    interaction_types = [
        ("Phone call", ["Pension follow-up", "Routine check-in", "Festival greetings",
                        "Issue discussion", "Mobilization request", "Personal congratulations"]),
        ("In-person meeting", ["Office visit", "Home visit", "Cooperative meeting",
                              "Wedding attendance", "Community event", "Temple function"]),
        ("Event attendance", ["Public rally", "Inauguration", "School function",
                             "Religious gathering", "Farmer meet"]),
        ("WhatsApp", ["Greetings", "Information share", "Quick check-in"]),
    ]
    
    for c in contacts:
        # Higher tier = more interactions
        n_inter = {"T1": random.randint(6, 12), "T2": random.randint(3, 7), "T3": random.randint(1, 4)}[c["tier"]]
        
        for _ in range(n_inter):
            itype, contexts = random.choice(interaction_types)
            context = random.choice(contexts)
            date = random_recent_date(180, skew_recent=False)
            interactions.append({
                "contact_id": c["id"],
                "date": date.isoformat(),
                "type": itype,
                "context": context,
                "initiated_by": random.choice(["MP_office", "contact"]),
                "outcome": random.choice(["positive", "neutral", "positive", "positive", "follow_up_needed"]),
            })
    
    return sorted(interactions, key=lambda x: x["date"], reverse=True)

def make_grievances(contacts):
    """Generate grievances - clustered by issue and geography for realism."""
    grievances = []
    grievance_id = 1
    
    # Generate ~120 grievances over the last 30 days, weighted by issue prevalence
    n_grievances = 120
    
    for _ in range(n_grievances):
        # Pick issue based on prevalence weights
        issue_choice = random.choices(
            ISSUE_TYPES,
            weights=[w for _, w, _ in ISSUE_TYPES]
        )[0]
        issue_name, _, hot_mandals = issue_choice
        
        # 70% chance the grievance is in a "hot" mandal for that issue (clustering)
        if random.random() < 0.70 and hot_mandals:
            mandal = random.choice(hot_mandals)
            # Find the segment for this mandal
            segment = next((seg for seg, mands in GEOGRAPHY.items() if mandal in mands), None)
        else:
            segment = random.choice(list(GEOGRAPHY.keys()))
            mandal = random.choice(GEOGRAPHY[segment])
        
        # Date: skewed toward recent for the trending feel
        date = random_recent_date(30, skew_recent=True)
        
        # Optionally link to a contact (40% of grievances are filed by/through a contact)
        linked_contact = None
        if random.random() < 0.4:
            local_contacts = [c for c in contacts if c["mandal"] == mandal]
            if local_contacts:
                linked_contact = random.choice(local_contacts)["id"]
        
        # Severity
        severity = random.choices(["low", "medium", "high"], weights=[0.4, 0.4, 0.2])[0]
        
        grievances.append({
            "id": f"G{grievance_id:04d}",
            "date": date.isoformat(),
            "issue_type": issue_name,
            "mandal": mandal,
            "assembly_segment": segment,
            "severity": severity,
            "linked_contact_id": linked_contact,
            "status": random.choices(["open", "in_progress", "resolved"], weights=[0.5, 0.3, 0.2])[0],
        })
        grievance_id += 1
    
    return sorted(grievances, key=lambda x: x["date"], reverse=True)

def make_reciprocity_entries(contacts):
    """For some contacts, add reciprocity ledger entries (favors given/received)."""
    entries = []
    
    favor_types_to_mp = [
        "Mobilized voters at booth", "Organized community gathering",
        "Defended MP in local meeting", "Shared MP's message on WhatsApp groups",
        "Hosted MP at home/business", "Contributed to party activities",
    ]
    favor_types_from_mp = [
        "Attended family wedding", "Resolved pending issue",
        "Recommendation letter", "Inauguration attendance",
        "Personal congratulations call", "Festival visit",
    ]
    
    # About 35% of contacts have at least one reciprocity entry
    for c in random.sample(contacts, int(len(contacts) * 0.35)):
        n_entries = random.randint(1, 3)
        for _ in range(n_entries):
            direction = random.choice(["to_mp", "from_mp"])
            if direction == "to_mp":
                favor = random.choice(favor_types_to_mp)
            else:
                favor = random.choice(favor_types_from_mp)
            
            entries.append({
                "contact_id": c["id"],
                "date": random_recent_date(180, skew_recent=False).isoformat(),
                "direction": direction,
                "description": favor,
                "acknowledged": random.choice([True, True, False]),
            })
    
    return entries

def make_emerging_signals(contacts):
    """For a few non-T1 contacts, plant 'emerging leader' signals."""
    # Pick 5 T2/T3 contacts and add signals
    candidates = [c for c in contacts if c["tier"] in ["T2", "T3"]]
    emerging = random.sample(candidates, 5)
    
    signal_templates = [
        "Mentioned in {n} field reports as a helpful local fixer",
        "Organized {n} community events in last 30 days without prompting",
        "Tagged by {n} different contacts in WhatsApp updates",
        "Attended {n} of our events unprompted in last 60 days",
        "Resolved {n} citizen issues through informal networks",
    ]
    
    signals = []
    for c in emerging:
        n_signals = random.randint(2, 4)
        for _ in range(n_signals):
            template = random.choice(signal_templates)
            signals.append({
                "contact_id": c["id"],
                "signal": template.format(n=random.randint(3, 7)),
                "detected_date": random_recent_date(30, skew_recent=True).isoformat(),
            })
    
    return signals

def make_calendar_slots():
    """MP's calendar for the current week - 20 hours total, some filled, some free."""
    # 7 days × multiple slots
    slots = []
    start = datetime.now().replace(hour=8, minute=0, second=0, microsecond=0) - timedelta(days=datetime.now().weekday())
    
    activities = [
        ("Constituency office hours", 2.0, "filled"),
        ("Phone calls block", 1.5, "filled"),
        ("Field visit", 3.0, "filled"),
        ("Party meeting", 2.0, "filled"),
        ("Available", 1.0, "free"),
        ("Available", 2.0, "free"),
        ("Available", 1.5, "free"),
    ]
    
    total_hours_used = 0
    target_used = 12  # 12 of 20 hours filled
    
    for day_offset in range(7):
        day = start + timedelta(days=day_offset)
        day_label = day.strftime("%a %d %b")
        
        # 2-4 slots per day
        n_slots = random.randint(1, 3)
        for _ in range(n_slots):
            act, dur, status = random.choice(activities)
            if status == "filled" and total_hours_used + dur > target_used:
                status = "free"
                act = "Available"
            slots.append({
                "day": day_label,
                "activity": act,
                "duration_hours": dur,
                "status": status,
            })
            if status == "filled":
                total_hours_used += dur
    
    return {"slots": slots, "used_hours": round(total_hours_used, 1), "total_hours": 20}


def make_news_digest():
    """Synthetic local news digest. In production this is replaced by a daily RSS/news-ingestion job."""
    today = datetime.now()
    items = [
        {
            "headline": "Pension verification delays reported across Sattenapalli and nearby villages",
            "source": "Local news desk",
            "category": "Welfare delivery",
            "mandal": "Sattenapalli",
            "assembly_segment": "Tadikonda",
            "published_at": (today - timedelta(hours=3)).isoformat(),
            "priority": "high",
            "narrative_risk": "Opposition may frame this as neglect of elderly beneficiaries if unresolved this week.",
            "why_mp_should_see": "This overlaps with a rising grievance cluster and affects a politically sensitive welfare beneficiary group.",
            "recommended_action": "Ask office to verify mandal-wise pending list, call two local validators, and prepare an escalation note before evening.",
        },
        {
            "headline": "Student groups ask for additional bus frequency between Tenali and Guntur during exam season",
            "source": "Campus reporter network",
            "category": "Youth / transport",
            "mandal": "Tenali Urban",
            "assembly_segment": "Tenali",
            "published_at": (today - timedelta(hours=6)).isoformat(),
            "priority": "medium",
            "narrative_risk": "Can become a youth-facing accessibility issue if ignored during exams.",
            "why_mp_should_see": "Good opportunity for neutral youth engagement and visible coordination with transport officials.",
            "recommended_action": "Delegate first call to youth coordinator; MP can send a short acknowledgement if verification confirms demand.",
        },
        {
            "headline": "Drinking water complaints resurface in Pedakakani after repair works",
            "source": "Field coordinator note",
            "category": "Civic issue",
            "mandal": "Pedakakani",
            "assembly_segment": "Guntur East",
            "published_at": (today - timedelta(hours=8)).isoformat(),
            "priority": "high",
            "narrative_risk": "Repeated issue after repair creates credibility risk for local follow-up claims.",
            "why_mp_should_see": "Repeated failure needs visible ownership and may require administrative escalation.",
            "recommended_action": "Assign grievance owner, collect before/after evidence, and schedule a mandal-level review call.",
        },
        {
            "headline": "Local sports clubs request support for summer tournament grounds and lighting",
            "source": "Youth volunteer channel",
            "category": "Youth / sports",
            "mandal": "Mangalagiri",
            "assembly_segment": "Mangalagiri",
            "published_at": (today - timedelta(hours=11)).isoformat(),
            "priority": "low",
            "narrative_risk": "Low risk, but useful for building a non-partisan youth presence.",
            "why_mp_should_see": "Small support can create a positive youth-facing touchpoint without heavy MP time.",
            "recommended_action": "Route to youth wing; consider a short MP video message if event participation is broad.",
        },
        {
            "headline": "Rumour circulates on edited clip from village meeting in Prathipadu",
            "source": "Digital monitoring cell",
            "category": "Narrative risk",
            "mandal": "Prathipadu",
            "assembly_segment": "Prathipadu",
            "published_at": (today - timedelta(hours=13)).isoformat(),
            "priority": "medium",
            "narrative_risk": "Clip may be amplified if no factual clarification is prepared.",
            "why_mp_should_see": "Leader should not respond directly, but spokesperson may need a verified fact note.",
            "recommended_action": "Monitor for velocity; prepare official clarification through spokesperson if it crosses local reach threshold.",
        },
    ]
    return {
        "generated_at": today.isoformat(),
        "collection_mode": "static_demo_seed",
        "items": items,
    }


if __name__ == "__main__":
    contacts = make_contacts(100)
    interactions = make_interactions(contacts)
    grievances = make_grievances(contacts)
    reciprocity = make_reciprocity_entries(contacts)
    signals = make_emerging_signals(contacts)
    calendar = make_calendar_slots()
    
    data = {
        "metadata": {
            "constituency": "Guntur (Lok Sabha)",
            "state": "Andhra Pradesh",
            "generated_at": datetime.now().isoformat(),
            "total_voters_estimate": 1500000,
            "active_contacts_managed": len(contacts),
            "production_target_contacts": 30000,
        },
        "geography": GEOGRAPHY,
        "contacts": contacts,
        "interactions": interactions,
        "grievances": grievances,
        "reciprocity": reciprocity,
        "emerging_signals": signals,
        "calendar": calendar,
        "news_digest": make_news_digest(),
    }
    
    out_path = Path(__file__).resolve().parent / "data.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    
    print(f"OK Generated {len(contacts)} contacts")
    print(f"OK Generated {len(interactions)} interactions")
    print(f"OK Generated {len(grievances)} grievances")
    print(f"OK Generated {len(reciprocity)} reciprocity entries")
    print(f"OK Generated {len(signals)} emerging-leader signals")
    print(f"OK Calendar: {calendar['used_hours']}/{calendar['total_hours']} hrs filled")
