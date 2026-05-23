from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


OUT = Path("MP_Constituency_Engagement_Strategy.pdf")

W, H = 1654, 2339  # A4 at 200 dpi
M = 130
CONTENT_W = W - 2 * M

INK = "#17202a"
MUTED = "#53616f"
SOFT = "#f6f8fb"
LINE = "#d8e0e8"
ACCENT = "#8f2f1b"
ACCENT_2 = "#0f6b66"
GOLD = "#b88725"
DARK = "#101820"
WHITE = "#ffffff"


def load_font(kind, size):
    fonts = Path(r"C:\Windows\Fonts")
    options = {
        "regular": ["aptos.ttf", "segoeui.ttf", "arial.ttf"],
        "bold": ["aptos-bold.ttf", "segoeuib.ttf", "arialbd.ttf"],
        "semi": ["aptos-semibold.ttf", "segoeuib.ttf", "arialbd.ttf"],
        "italic": ["aptos-italic.ttf", "segoeuii.ttf", "ariali.ttf"],
    }[kind]
    for name in options:
        path = fonts / name
        if path.exists():
            return ImageFont.truetype(str(path), size)
    return ImageFont.load_default()


F = {
    "kicker": load_font("bold", 22),
    "title": load_font("bold", 58),
    "subtitle": load_font("regular", 31),
    "h1": load_font("bold", 39),
    "h2": load_font("semi", 30),
    "body": load_font("regular", 26),
    "body_b": load_font("bold", 26),
    "small": load_font("regular", 22),
    "small_b": load_font("bold", 22),
    "tiny": load_font("regular", 18),
}


class StrategyPDF:
    def __init__(self):
        self.pages = []
        self.page_no = 0
        self.new_page(cover=True)

    def new_page(self, cover=False):
        self.img = Image.new("RGB", (W, H), WHITE)
        self.d = ImageDraw.Draw(self.img)
        self.y = M
        self.page_no += 1
        if not cover:
            self.header()
        self.pages.append(self.img)

    def header(self):
        self.d.text((M, 58), "Constituency Engagement Strategy", font=F["tiny"], fill=MUTED)
        self.d.line((M, 92, W - M, 92), fill=LINE, width=2)
        self.y = M

    def footer(self):
        for i, page in enumerate(self.pages):
            d = ImageDraw.Draw(page)
            d.line((M, H - 92, W - M, H - 92), fill=LINE, width=2)
            d.text((M, H - 70), "Confidential strategy document", font=F["tiny"], fill=MUTED)
            label = str(i + 1)
            d.text((W - M - d.textlength(label, font=F["tiny"]), H - 70), label, font=F["tiny"], fill=MUTED)

    def ensure(self, height):
        if self.y + height > H - 140:
            self.new_page()

    def text(self, x, y, value, font, fill=INK):
        self.d.text((x, y), value, font=font, fill=fill)

    def wrap(self, value, font, width):
        words = value.split()
        lines = []
        current = ""
        for word in words:
            trial = f"{current} {word}".strip()
            if self.d.textlength(trial, font=font) <= width:
                current = trial
            else:
                if current:
                    lines.append(current)
                current = word
        if current:
            lines.append(current)
        return lines

    def para(self, value, font=None, fill=INK, gap=22, width=CONTENT_W, x=None):
        font = font or F["body"]
        x = M if x is None else x
        lines = self.wrap(value, font, width)
        self.ensure(len(lines) * 36 + gap)
        for line in lines:
            self.text(x, self.y, line, font, fill)
            self.y += 36
        self.y += gap

    def heading(self, value):
        self.ensure(100)
        self.y += 8
        self.d.line((M, self.y, M + 72, self.y), fill=ACCENT, width=5)
        self.y += 22
        self.text(M, self.y, value, F["h1"], DARK)
        self.y += 64

    def subheading(self, value):
        self.ensure(58)
        self.text(M, self.y, value, F["h2"], DARK)
        self.y += 48

    def callout(self, value, accent=ACCENT):
        lines = self.wrap(value, F["body"], CONTENT_W - 56)
        height = len(lines) * 36 + 54
        self.ensure(height + 20)
        self.d.rounded_rectangle((M, self.y, W - M, self.y + height), radius=16, fill="#fff8f4", outline="#e9c4b2", width=2)
        self.d.rectangle((M, self.y, M + 12, self.y + height), fill=accent)
        y = self.y + 26
        for line in lines:
            self.text(M + 34, y, line, F["body"], INK)
            y += 36
        self.y += height + 24

    def bullets(self, items, gap=12):
        for item in items:
            lines = self.wrap(item, F["body"], CONTENT_W - 48)
            self.ensure(len(lines) * 36 + gap)
            self.text(M, self.y, "-", F["body_b"], ACCENT)
            y = self.y
            for line in lines:
                self.text(M + 38, y, line, F["body"], INK)
                y += 36
            self.y = y + gap

    def numbered_cards(self, items):
        for idx, (title, body) in enumerate(items, 1):
            lines = self.wrap(body, F["small"], CONTENT_W - 124)
            height = max(112, len(lines) * 31 + 66)
            self.ensure(height + 18)
            self.d.rounded_rectangle((M, self.y, W - M, self.y + height), radius=14, fill=SOFT, outline=LINE, width=2)
            self.d.ellipse((M + 22, self.y + 24, M + 72, self.y + 74), fill=ACCENT)
            self.text(M + 39, self.y + 34, str(idx), F["small_b"], WHITE)
            self.text(M + 94, self.y + 22, title, F["body_b"], DARK)
            y = self.y + 58
            for line in lines:
                self.text(M + 94, y, line, F["small"], MUTED)
                y += 31
            self.y += height + 18

    def table(self, headers, rows, widths):
        col_w = [int(CONTENT_W * w) for w in widths]
        for row_no, row in enumerate([headers] + rows):
            font = F["small_b"] if row_no == 0 else F["small"]
            fill = "#eaf0f5" if row_no == 0 else WHITE
            line_sets = []
            max_lines = 1
            for value, cw in zip(row, col_w):
                lines = self.wrap(str(value), font, cw - 24)
                line_sets.append(lines)
                max_lines = max(max_lines, len(lines))
            row_h = max(64, max_lines * 31 + 30)
            self.ensure(row_h + 4)
            x = M
            for lines, cw in zip(line_sets, col_w):
                self.d.rectangle((x, self.y, x + cw, self.y + row_h), fill=fill, outline=LINE, width=2)
                y = self.y + 15
                for line in lines:
                    self.text(x + 12, y, line, font, DARK if row_no == 0 else INK)
                    y += 31
                x += cw
            self.y += row_h
        self.y += 28

    def metric_strip(self):
        gap = 22
        box_w = (CONTENT_W - 2 * gap) // 3
        metrics = [
            ("20 hours", "weekly personal attention budget"),
            ("30,000", "priority relationships to manage"),
            ("1 system", "shared operating rhythm for office and field"),
        ]
        self.ensure(160)
        for i, (num, label) in enumerate(metrics):
            x = M + i * (box_w + gap)
            self.d.rounded_rectangle((x, self.y, x + box_w, self.y + 138), radius=16, fill=SOFT, outline=LINE, width=2)
            self.text(x + 20, self.y + 22, num, F["h2"], ACCENT)
            for j, line in enumerate(self.wrap(label, F["small"], box_w - 40)):
                self.text(x + 20, self.y + 78 + j * 30, line, F["small"], MUTED)
        self.y += 172

    def save(self):
        self.footer()
        self.pages[0].save(OUT, "PDF", resolution=200, save_all=True, append_images=self.pages[1:])


pdf = StrategyPDF()
pdf.text(M, 150, "CONFIDENTIAL STRATEGY NOTE", F["kicker"], ACCENT)
pdf.text(M, 225, "AI-Assisted Constituency", F["title"], DARK)
pdf.text(M, 294, "Engagement Operating Model", F["title"], DARK)
pdf.y = 390
pdf.para(
    "A professional operating design for an MP office that must stay connected with a large constituency network while protecting the MP's scarce personal attention.",
    F["subtitle"],
    MUTED,
    gap=34,
)
pdf.metric_strip()
pdf.callout(
    "Strategic intent: convert scattered political, grievance, community, and field signals into a disciplined weekly operating rhythm. The system should tell the office where personal presence matters, what can be delegated, what must be followed up, and which local risks are forming early.",
    ACCENT,
)
pdf.subheading("Document Structure")
pdf.bullets([
    "Executive position",
    "Operating workflow",
    "Prioritisation framework",
    "AI usage and prompt discipline",
    "Organisation structure",
    "Political strategy layer",
    "Leader brand and narrative governance",
    "Digital presence and youth trust",
    "MP familiarity and local presence",
    "Backend and governance model",
    "Implementation roadmap",
])

pdf.new_page()
pdf.heading("1. Executive Position")
pdf.para("The central constraint is not the number of voters or the availability of data. The central constraint is the MP's personal attention. A constituency office receives thousands of weak and strong signals every week: grievances, relationship expectations, community events, factional movement, booth feedback, media narratives, and opposition activity. Only a small number deserve direct MP time.")
pdf.para("The proposed system is an operating model for deciding that allocation. It combines structured field discipline, clear human ownership, transparent prioritisation, and carefully bounded AI support. Its purpose is not to automate political judgment. Its purpose is to make the organisation more timely, more accountable, and less dependent on memory or informal WhatsApp forwarding.")
pdf.callout("The MP should see only decisions and context. The office should see the full workbench. Field teams should see only the tasks they own. This separation is essential for scale.")

pdf.heading("2. Operating Workflow")
pdf.numbered_cards([
    ("Capture signals", "Collect field notes, grievance updates, contact changes, event information, local media inputs, opposition movement, and pending commitments through a standard intake format."),
    ("Structure and verify", "Classify each signal by geography, contact, issue type, urgency, sensitivity, owner, and required follow-up. Sensitive classifications require human confirmation."),
    ("Prioritise daily", "Rank people, places, and issues for action using a transparent framework that balances influence, timing, coverage gaps, issue heat, and organisational risk."),
    ("Approve the MP brief", "A senior aide reviews the proposed list, removes weak recommendations, adds political context, and approves only the few items that need the MP's personal attention."),
    ("Execute and close loops", "Calls, meetings, field visits, escalations, and delegated tasks are recorded with outcomes. The system tracks whether promises were closed, not just whether contact happened."),
])

pdf.heading("3. Prioritisation Framework")
pdf.para("The prioritisation model should be expressed in office language, not technical language. Every recommendation must answer four questions: why this person, why this place, why now, and what action is expected.")
pdf.table(
    ["Signal", "What it measures", "How it changes priority"],
    [
        ["Relationship importance", "Role, reach, credibility, booth influence, social standing, and ability to mobilise.", "Raises the priority of high-leverage relationships without allowing only elites to dominate."],
        ["Relationship decay", "Time since meaningful contact relative to the person's importance.", "Surfaces important allies, workers, and community leaders who are going cold."],
        ["Immediate trigger", "Recent grievance, local event, life event, conflict, promise, or public narrative.", "Moves a contact or location upward when timing matters."],
        ["Reciprocity obligation", "Help received by the MP or organisation that has not been acknowledged.", "Protects trust by ensuring respect and gratitude are not forgotten."],
        ["Coverage gap", "Under-engaged geography, booth, community group, or organisational unit.", "Prevents repeated attention to the same familiar circles."],
        ["Issue heat", "Acceleration, severity, unresolved status, and public visibility of local issues.", "Identifies problems before they become visible anger."],
        ["Organisational risk", "Weak booth structure, factional friction, opposition pressure, or inactive local ownership.", "Directs senior attention where local machinery is vulnerable."],
        ["Calendar relevance", "Festival, community gathering, death, wedding, association event, or anniversary.", "Ensures the office acts at moments when presence or absence is politically noticed."],
    ],
    [0.22, 0.38, 0.40],
)
pdf.subheading("Decision rule")
pdf.bullets([
    "Direct MP time is reserved for high-priority relationships, sensitive issues, visible governance moments, and organisational risks that cannot be solved by routine staff follow-up.",
    "Delegation is preferred when a field coordinator, mandal leader, grievance owner, or administrative channel can resolve the matter without reducing political trust.",
    "Cooldown rules are required so the same influential people do not repeatedly consume the MP's schedule while neglected areas remain invisible.",
    "Every high-priority recommendation must show evidence, owner, suggested action, and the risk of not acting.",
])

pdf.heading("4. AI Usage and Prompt Discipline")
pdf.para("AI should be used as an analytical and drafting layer. It should not decide political commitments, send messages independently, classify sensitive identity attributes without review, or substitute for field verification.")
pdf.table(
    ["AI-assisted task", "Expected output", "Human control"],
    [
        ["Brief preparation", "Two or three sentence context note for the MP.", "Senior aide approves before use."],
        ["Field report structuring", "Issue type, location, severity, owner, follow-up, uncertainty.", "Operator verifies sensitive or low-confidence fields."],
        ["Issue clustering", "Similar complaints grouped by location and theme.", "Field team confirms whether it is real, duplicated, or politically distorted."],
        ["Emerging leader scan", "Evidence summary and verification questions.", "Local organisation validates reputation and alignment."],
        ["Weekly strategy memo", "Risks, opportunities, gaps, and proposed time allocation.", "MP office makes final decisions."],
    ],
    [0.28, 0.38, 0.34],
)
pdf.subheading("Sample prompt standard")
pdf.callout("Write a concise briefing for the MP using only verified facts. Explain why this contact or issue matters today, identify the strongest evidence, state the recommended action, and flag uncertainty. Do not invent facts, do not make commitments, and do not draft a message for release without approval.", ACCENT_2)

pdf.heading("5. Organisation Structure")
pdf.para("The system should mirror the way a strong constituency organisation actually works: the MP office sets priorities, assembly and mandal teams validate ground truth, booth teams capture weak signals early, and specialised wings maintain issue-specific and community-specific relationships.")
pdf.table(
    ["Layer", "Responsibility", "Operating output"],
    [
        ["MP office", "Owns scarce MP time, sensitive relationships, final prioritisation, and political judgment.", "Approved daily brief, weekly time plan, sensitive decision log."],
        ["Assembly segment team", "Translates priorities into local execution and verifies segment-level risks.", "Segment watchlist, unresolved issues, key local leaders, field validation."],
        ["Mandal team", "Maintains local relationship coverage and monitors routine grievances.", "Mandal contact health, event calendar, task closure, escalation requests."],
        ["Booth team", "Captures voter-facing issues, worker morale, turnout risk, and local narratives.", "Early warning signals, booth health score, contact updates."],
        ["Wings and cells", "Handle youth, women, farmers, traders, professional groups, and community networks.", "Targeted engagement lists, event opportunities, issue-specific feedback."],
        ["War room", "Tracks media narratives, opposition activity, rumours, and rapid response needs.", "Narrative risk alerts, fact packs, response recommendations."],
    ],
    [0.22, 0.42, 0.36],
)

pdf.heading("6. Political Strategy Layer")
pdf.para("The operating model must be politically intelligent, not merely efficient. It should integrate booth management, social timing, community representation, issue escalation, and opposition tracking into one weekly decision process.")
pdf.numbered_cards([
    ("Booth management", "Map important contacts, workers, influencers, unresolved grievances, and risk signals to booth and mandal ownership. Senior attention should go where booth health is weak or strategically important."),
    ("Community representation", "Track whether engagement is balanced across important social groups and local networks. The system should flag neglect, but humans must interpret and approve all sensitive decisions."),
    ("Festival and social calendar", "Use a rolling 30-day calendar for festivals, local gatherings, condolence visits, weddings, association meetings, and anniversaries. Presence matters most when timing is socially meaningful."),
    ("Opposition and narrative tracking", "Record local claims, visits, rumours, and issue campaigns. Recommend whether the response should be service delivery, factual clarification, local leader engagement, or MP presence."),
    ("Promise discipline", "Every commitment made by the MP or office must have an owner, due date, status, and closure note. Broken promises damage trust more than no promise at all."),
])

pdf.heading("7. Leader Brand and Narrative Governance")
pdf.para("The leader's public image is a strategic asset. It should be protected through disciplined communication, clear escalation rules, and a spokesperson layer that handles routine rebuttal, misinformation correction, and hostile online noise. The leader should speak directly only when the moment requires stature, reassurance, policy clarity, or official accountability.")
pdf.table(
    ["Situation", "Default action", "Reason"],
    [
        ["Low-reach abuse or bait", "Ignore and monitor.", "Direct response lowers stature and rewards provocation."],
        ["Repeated rumour or local chatter", "Track velocity and source pattern.", "Some narratives become risks only when repetition grows."],
        ["Misinformation or edited clip", "Digital team or authorised spokesperson issues factual correction.", "Keeps the leader above daily counter-noise."],
        ["Real service-delivery criticism", "Office issues status update with owner and next step.", "Shows accountability without over-politicising a solvable issue."],
        ["Major public concern or crisis", "Leader responds directly with verified facts and reassurance.", "Personal voice matters when trust, safety, or public confidence is at stake."],
    ],
    [0.27, 0.36, 0.37],
)
pdf.bullets([
    "Official responses should be calm, factual, non-personal, and evidence-backed.",
    "The leader should avoid reactive exchanges, trolling, personal attacks, and low-quality controversy.",
    "AI may classify narrative risk, detect misinformation velocity, summarize sentiment, and draft response options, but humans must approve all public communication.",
    "A reputation risk log should track repeated allegations, false claims, unresolved public complaints, and sensitive issues requiring senior review.",
])

pdf.heading("8. Digital Presence and Youth Trust")
pdf.para("Digital strategy should not be limited to publicity. It should create a recognizable public identity, convert constituency work into visible evidence of follow-through, and build a neutral youth-facing image around access, opportunity, and problem-solving.")
pdf.numbered_cards([
    ("Signature content formats", "Create repeatable formats people recognize: weekly constituency update, issue solved, youth voice, village spotlight, behind the visit, local hero, and ask the office."),
    ("Proof-of-work communication", "Show before/after progress, files moved, officers contacted, site visits, grievance closure, and citizen updates. Credibility grows when the public sees follow-through."),
    ("Local language and cultural tone", "Content should sound local, not like a generic press release. Use constituency references, local events, and culturally familiar language while keeping official tone disciplined."),
    ("Volunteer creator network", "Build a network of local youth creators, photographers, editors, campus volunteers, and issue reporters. They should both amplify content and feed ground sentiment back to the office."),
    ("Neutral youth platforms", "Run non-partisan career guidance, job alerts, skill workshops, sports events, internship support, student listening circles, and entrepreneurship mentoring under a service-oriented identity."),
    ("Respect dissent", "Youth trust requires calm handling of criticism. Tough questions should be answered with facts and follow-up, not treated as hostility."),
])
pdf.callout("Youth engagement should be issue-led rather than party-led. The goal is to make the leader useful and accessible to students, first-time voters, creators, job seekers, athletes, entrepreneurs, and young professionals irrespective of political preference.", ACCENT_2)

pdf.heading("9. MP Familiarity and Local Presence")
pdf.para("Because MLAs and local representatives are usually the everyday face of politics, an MP can be perceived as distant even while doing significant work. The operating model must deliberately make the MP familiar, locally aware, and visible in meaningful ways.")
pdf.table(
    ["Strategy", "How it works", "Expected impact"],
    [
        ["Local face calendar", "Separate visibility calendar for mandal rotation, small meetings, worker recognition, cultural events, issue reviews, and village/ward walk-throughs.", "Creates repeated presence beyond large public meetings."],
        ["Coordination with local leaders", "Appear with local representatives, mandal leaders, sarpanches, respected civic figures, and issue owners.", "Builds familiarity without creating local competition or parallel structures."],
        ["Constituency memory", "Brief the MP before interactions with names, past promises, family events, local issues, and sensitivities.", "Makes meetings personal and credible."],
        ["Micro-presence", "Use short calls, voice notes, festival greetings, condolence messages, video check-ins, and issue updates.", "Extends familiarity despite limited physical time."],
        ["MP as escalator", "Position the MP as the person who can escalate larger administrative, parliamentary, state, or central issues.", "Clarifies why MP attention matters even when local representatives handle daily work."],
        ["Absence alerts", "Flag mandals, booths, youth groups, or communities where the MP has not been visible recently.", "Prevents the distant-leader perception from forming unnoticed."],
    ],
    [0.22, 0.43, 0.35],
)
pdf.bullets([
    "Every booth or local cluster should receive some MP touchpoint over a defined cycle: visit, worker call, voice note, issue update, greeting, or recognition.",
    "Recurring public formats such as office day, mandal review hour, youth listening circle, village issue follow-up, and worker recognition can make presence predictable.",
    "Local storytelling should show the MP with citizens, workers, students, farmers, women groups, and small business owners, not only on formal stages.",
])

pdf.heading("10. Backend and Governance Model")
pdf.para("A production deployment should be treated as sensitive political and personal data infrastructure. The backend must protect data, preserve auditability, and keep AI calls behind controlled services.")
pdf.table(
    ["Capability", "Production requirement", "Reason"],
    [
        ["Identity and access", "Role-based permissions for MP, senior aides, operators, field teams, and administrators.", "Prevents unnecessary exposure of sensitive contacts and intelligence."],
        ["Contact database", "Structured contact graph with deduplication, ownership, history, and geography.", "Creates one source of truth for the organisation."],
        ["Task and promise tracker", "Owner, due date, status, escalation path, and closure evidence.", "Turns political intent into accountable execution."],
        ["Scoring jobs", "Scheduled prioritisation and alerting based on verified data.", "Keeps daily recommendations current."],
        ["AI service", "Backend-only prompts, retrieval, redaction, logs, and human approval gates.", "Prevents leakage and hallucination-led action."],
        ["Audit logs", "Record changes, approvals, AI outputs, and final actions.", "Builds trust and supports correction when data is wrong."],
    ],
    [0.25, 0.42, 0.33],
)

pdf.heading("11. Implementation Roadmap")
pdf.table(
    ["Phase", "Objective", "Deliverable"],
    [
        ["Phase 1", "Create trusted contact graph and ownership structure.", "Clean contact database mapped to geography, role, relationship tier, and responsible owner."],
        ["Phase 2", "Establish the daily review rhythm.", "Morning priority list, issue watchlist, pending promises, and delegated follow-up queue."],
        ["Phase 3", "Add political intelligence signals.", "Booth health, calendar moments, coverage gaps, community representation, and opposition activity."],
        ["Phase 4", "Introduce bounded AI assistance.", "Grounded briefings, report structuring, issue clustering, and strategy memos under human review."],
        ["Phase 5", "Optimize from outcomes.", "Refined weights and workflows based on response rates, issue closure, relationship recovery, and field validation."],
    ],
    [0.18, 0.39, 0.43],
)
pdf.callout("Final strategic position: the system should make the office behave like a disciplined organisation. It should reduce missed follow-ups, surface neglected areas, protect the MP's attention, and ensure that every personal engagement has timing, context, and follow-through.", ACCENT)
pdf.para("Data governance note: real contact data, personal information, sensitive political intelligence, and AI logs must remain in controlled backend systems with audit trails and role-based access. Public or shared materials should not contain live operational data.", F["small"], MUTED)

pdf.save()
print(f"Wrote {OUT.resolve()} ({OUT.stat().st_size} bytes)")
