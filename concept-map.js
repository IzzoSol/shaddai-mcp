// Copyright 2026 Israel Hicks (IzzoSol)
// SPDX-License-Identifier: Apache-2.0
'use strict';
// Domain concept map: bridges user vocabulary to corpus vocabulary so
// semantic retrieval works. 'making a commercial' -> cinematography terms.
const CONCEPTS = {
  "commercial": [
    "cinematography",
    "cinema",
    "shot",
    "camera",
    "angle",
    "footage",
    "b roll",
    "film",
    "editing",
    "storytelling",
    "script",
    "director",
    "lighting",
    "framing",
    "composition",
    "color",
    "documentary",
    "production",
    "scene",
    "premiere",
    "post production",
    "advertisement",
    "marketing",
    "campaign",
    "brand",
    "ugc",
    "creative",
    "promo",
    "video"
  ],
  "commercials": [
    "cinematography",
    "cinema",
    "shot",
    "camera",
    "angle",
    "footage",
    "b roll",
    "film",
    "editing",
    "storytelling",
    "script",
    "director",
    "lighting",
    "framing",
    "composition",
    "color",
    "documentary",
    "production",
    "scene",
    "premiere",
    "post production",
    "advertisement",
    "marketing",
    "campaign",
    "brand",
    "ugc",
    "creative",
    "promo",
    "video"
  ],
  "ad": [
    "advertisement",
    "marketing",
    "campaign",
    "creative",
    "copy",
    "headline",
    "call to action",
    "cta",
    "conversion",
    "video",
    "commercial"
  ],
  "ads": [
    "advertisement",
    "marketing",
    "campaign",
    "creative",
    "copy",
    "headline",
    "call to action",
    "cta",
    "conversion",
    "video",
    "commercial"
  ],
  "camera": [
    "cinematic",
    "shot",
    "angle",
    "composition",
    "lens",
    "framing",
    "depth of field",
    "aperture",
    "film",
    "videography"
  ],
  "cameras": [
    "cinematic",
    "shot",
    "angle",
    "composition",
    "lens",
    "framing",
    "depth of field",
    "aperture",
    "film",
    "videography"
  ],
  "angle": [
    "shot",
    "camera",
    "composition",
    "framing",
    "cinematic",
    "pov",
    "close up",
    "wide",
    "medium"
  ],
  "angles": [
    "shot",
    "camera",
    "composition",
    "framing",
    "cinematic",
    "pov",
    "close up",
    "wide",
    "medium"
  ],
  "shot": [
    "cinematic",
    "camera",
    "angle",
    "composition",
    "b roll",
    "framing",
    "scene"
  ],
  "shots": [
    "cinematic",
    "camera",
    "angle",
    "composition",
    "b roll",
    "framing",
    "scene"
  ],
  "video": [
    "cinematography",
    "cinema",
    "shot",
    "camera",
    "angle",
    "footage",
    "b roll",
    "film",
    "editing",
    "storytelling",
    "script",
    "director",
    "lighting",
    "framing",
    "composition",
    "color",
    "documentary",
    "production",
    "scene",
    "premiere",
    "post production",
    "filmmaking",
    "motion",
    "animation",
    "ugc",
    "shorts",
    "clip",
    "edit"
  ],
  "videos": [
    "cinematography",
    "cinema",
    "shot",
    "camera",
    "angle",
    "footage",
    "b roll",
    "film",
    "editing",
    "storytelling",
    "script",
    "director",
    "lighting",
    "framing",
    "composition",
    "color",
    "documentary",
    "production",
    "scene",
    "premiere",
    "post production",
    "filmmaking",
    "motion",
    "animation",
    "ugc",
    "shorts",
    "clip",
    "edit"
  ],
  "film": [
    "cinematography",
    "cinema",
    "shot",
    "camera",
    "angle",
    "footage",
    "b roll",
    "film",
    "editing",
    "storytelling",
    "script",
    "director",
    "lighting",
    "framing",
    "composition",
    "color",
    "documentary",
    "production",
    "scene",
    "premiere",
    "post production"
  ],
  "filmmaking": [
    "cinematography",
    "cinema",
    "shot",
    "camera",
    "angle",
    "footage",
    "b roll",
    "film",
    "editing",
    "storytelling",
    "script",
    "director",
    "lighting",
    "framing",
    "composition",
    "color",
    "documentary",
    "production",
    "scene",
    "premiere",
    "post production",
    "production"
  ],
  "acting": [
    "character",
    "dialogue",
    "emotion",
    "role",
    "performance",
    "authentic"
  ],
  "script": [
    "dialogue",
    "scene",
    "storytelling",
    "character",
    "beat",
    "structure",
    "screenplay"
  ],
  "scripting": [
    "dialogue",
    "scene",
    "storytelling",
    "character",
    "beat",
    "structure",
    "screenplay"
  ],
  "story": [
    "narrative",
    "storytelling",
    "plot",
    "character",
    "arc",
    "beats",
    "structure",
    "pacing"
  ],
  "storytelling": [
    "narrative",
    "plot",
    "character",
    "arc",
    "beats",
    "structure",
    "pacing",
    "hooks"
  ],
  "design": [
    "aesthetic",
    "visual",
    "palette",
    "color",
    "layout",
    "typography",
    "ui",
    "brand",
    "composition",
    "style",
    "graphic"
  ],
  "designer": [
    "aesthetic",
    "visual",
    "palette",
    "color",
    "layout",
    "typography",
    "ui",
    "brand",
    "composition"
  ],
  "brand": [
    "identity",
    "logo",
    "voice",
    "positioning",
    "palette",
    "marketing",
    "audience",
    "values"
  ],
  "branding": [
    "identity",
    "logo",
    "voice",
    "positioning",
    "palette",
    "marketing",
    "audience",
    "values"
  ],
  "logo": [
    "brand",
    "identity",
    "mark",
    "symbol",
    "visual",
    "typography",
    "palette",
    "design"
  ],
  "color": [
    "palette",
    "hue",
    "saturation",
    "lightness",
    "hex",
    "rgb",
    "complementary",
    "harmony",
    "contrast"
  ],
  "colors": [
    "palette",
    "hue",
    "saturation",
    "lightness",
    "hex",
    "rgb",
    "complementary",
    "harmony",
    "contrast"
  ],
  "colour": [
    "palette",
    "hue",
    "saturation",
    "lightness",
    "hex",
    "rgb",
    "complementary",
    "harmony",
    "contrast"
  ],
  "ui": [
    "interface",
    "ux",
    "layout",
    "components",
    "design system",
    "interaction",
    "accessibility",
    "usability",
    "web",
    "app"
  ],
  "website": [
    "web",
    "landing page",
    "conversion",
    "copy",
    "seo",
    "frontend",
    "interface",
    "design",
    "ux"
  ],
  "websites": [
    "web",
    "landing page",
    "conversion",
    "copy",
    "seo",
    "frontend",
    "interface"
  ],
  "seo": [
    "search engine",
    "ranking",
    "keyword",
    "meta",
    "organic traffic",
    "audit",
    "content",
    "backlink"
  ],
  "marketing": [
    "campaign",
    "audience",
    "positioning",
    "funnel",
    "conversion",
    "growth",
    "content",
    "brand"
  ],
  "sales": [
    "pitch",
    "close",
    "funnel",
    "lead",
    "objection",
    "prospect",
    "conversion",
    "demo"
  ],
  "money": [
    "revenue",
    "pricing",
    "cost",
    "profit",
    "margin",
    "cash flow",
    "roi",
    "unit economics"
  ],
  "invest": [
    "portfolio",
    "allocation",
    "risk",
    "returns",
    "diversification",
    "position sizing",
    "crypto"
  ],
  "trading": [
    "entry",
    "exit",
    "stop loss",
    "take profit",
    "position",
    "signal",
    "momentum",
    "liquidity"
  ],
  "crypto": [
    "blockchain",
    "token",
    "wallet",
    "defi",
    "nft",
    "solana",
    "ethereum",
    "on chain"
  ],
  "research": [
    "investigation",
    "analysis",
    "study",
    "evidence",
    "sources",
    "hypothesis",
    "data"
  ],
  "learn": [
    "study",
    "course",
    "practice",
    "understand",
    "teach",
    "curriculum",
    "explain"
  ],
  "teaching": [
    "explain",
    "educate",
    "tutorial",
    "guide",
    "curriculum",
    "lesson",
    "learn"
  ],
  "explain": [
    "teach",
    "describe",
    "clarify",
    "understand",
    "why",
    "how"
  ],
  "why": [
    "reason",
    "cause",
    "rationale",
    "because",
    "motivation",
    "purpose"
  ],
  "how": [
    "process",
    "method",
    "steps",
    "procedure",
    "tutorial",
    "guide"
  ],
  "plan": [
    "roadmap",
    "strategy",
    "schedule",
    "milestone",
    "steps",
    "objective",
    "timeline"
  ],
  "planning": [
    "roadmap",
    "strategy",
    "schedule",
    "milestone",
    "steps",
    "objective",
    "timeline"
  ],
  "build": [
    "construct",
    "create",
    "implement",
    "develop",
    "make",
    "ship"
  ],
  "fix": [
    "repair",
    "debug",
    "solve",
    "resolve",
    "patch",
    "bug",
    "issue"
  ],
  "improve": [
    "optimize",
    "enhance",
    "better",
    "upgrade",
    "refine",
    "polish"
  ],
  "game": [
    "gameplay",
    "mechanic",
    "level design",
    "player",
    "loop",
    "quest",
    "enemy",
    "score"
  ],
  "games": [
    "gameplay",
    "mechanic",
    "level design",
    "player",
    "loop",
    "quest",
    "enemy",
    "score"
  ],
  "gaming": [
    "gameplay",
    "mechanic",
    "level design",
    "player",
    "loop",
    "quest",
    "enemy",
    "score"
  ],
  "3d": [
    "three.js",
    "model",
    "mesh",
    "geometry",
    "material",
    "lighting",
    "camera",
    "scene",
    "render"
  ],
  "motion": [
    "animation",
    "keyframe",
    "easing",
    "transition",
    "gsap",
    "remotion",
    "render"
  ],
  "animation": [
    "keyframe",
    "easing",
    "transition",
    "motion",
    "remotion",
    "gsap",
    "timeline",
    "tween"
  ],
  "audio": [
    "sound",
    "music",
    "frequency",
    "waveform",
    "mix",
    "mastering",
    "tts",
    "narration"
  ],
  "music": [
    "sound",
    "audio",
    "frequency",
    "chord",
    "tempo",
    "composition",
    "mastering",
    "mood",
    "mix"
  ],
  "food": [
    "recipe",
    "cook",
    "ingredient",
    "cuisine",
    "meal",
    "nutrition"
  ],
  "health": [
    "fitness",
    "nutrition",
    "wellness",
    "exercise",
    "sleep",
    "medical"
  ],
  "relationship": [
    "partner",
    "dating",
    "communication",
    "attachment",
    "love",
    "intimacy",
    "conflict",
    "trust"
  ],
  "kids": [
    "child",
    "parenting",
    "development",
    "education",
    "youth"
  ],
  "home": [
    "interior",
    "furniture",
    "decor",
    "renovation",
    "kitchen",
    "bedroom",
    "garden",
    "diy"
  ],
  "car": [
    "vehicle",
    "engine",
    "maintenance",
    "driving",
    "insurance",
    "fuel",
    "repair"
  ],
  "law": [
    "legal",
    "contract",
    "compliance",
    "liability",
    "rights",
    "attorney"
  ],
  "legal": [
    "contract",
    "compliance",
    "liability",
    "rights",
    "attorney",
    "clause",
    "indemnity",
    "termination"
  ],
  "business": [
    "company",
    "strategy",
    "operations",
    "market",
    "revenue",
    "team",
    "process",
    "pricing",
    "profit",
    "customer"
  ],
  "company": [
    "business",
    "organization",
    "team",
    "operations",
    "strategy"
  ],
  "team": [
    "collaboration",
    "roles",
    "workflow",
    "communication",
    "delegation",
    "ownership",
    "hiring",
    "leadership"
  ],
  "meeting": [
    "agenda",
    "notes",
    "action items",
    "attendees",
    "decision",
    "follow up",
    "communication",
    "presentation"
  ],
  "email": [
    "inbox",
    "subject",
    "reply",
    "send",
    "newsletter",
    "deliverability",
    "copy",
    "sequence",
    "open rate"
  ],
  "writing": [
    "copy",
    "draft",
    "edit",
    "prose",
    "tone",
    "voice",
    "style",
    "outline",
    "revision"
  ],
  "content": [
    "copy",
    "writing",
    "blog",
    "post",
    "article",
    "script",
    "storytelling",
    "video",
    "marketing",
    "creative"
  ],
  "social media": [
    "post",
    "platform",
    "audience",
    "engagement",
    "hashtag",
    "algorithm",
    "video",
    "creator",
    "content"
  ],
  "data": [
    "metrics",
    "analysis",
    "dataset",
    "measurement",
    "statistics",
    "trends"
  ],
  "security": [
    "vulnerability",
    "threat",
    "audit",
    "permission",
    "encryption",
    "hygiene",
    "pii"
  ],
  "privacy": [
    "pii",
    "gdpr",
    "consent",
    "data handling",
    "anonymization",
    "retention"
  ],
  "youtube": [
    "video",
    "thumbnail",
    "retention",
    "channel",
    "audience",
    "seo",
    "script",
    "monetization"
  ],
  "instagram": [
    "reels",
    "post",
    "story",
    "influencer",
    "creator",
    "audience",
    "engagement",
    "hashtag"
  ],
  "tiktok": [
    "reels",
    "short",
    "trend",
    "hook",
    "sound",
    "creator",
    "algorithm",
    "ugc"
  ],
  "song": [
    "sound",
    "audio",
    "frequency",
    "chord",
    "tempo",
    "composition",
    "mastering",
    "mood",
    "mix"
  ],
  "movie": [
    "cinematography",
    "cinema",
    "shot",
    "camera",
    "angle",
    "footage",
    "b roll",
    "film",
    "editing",
    "storytelling",
    "script",
    "director",
    "lighting",
    "framing",
    "composition",
    "color",
    "documentary",
    "production",
    "scene",
    "premiere",
    "post production"
  ],
  "movies": [
    "cinematography",
    "cinema",
    "shot",
    "camera",
    "angle",
    "footage",
    "b roll",
    "film",
    "editing",
    "storytelling",
    "script",
    "director",
    "lighting",
    "framing",
    "composition",
    "color",
    "documentary",
    "production",
    "scene",
    "premiere",
    "post production"
  ],
  "cinematography": [
    "cinematography",
    "cinema",
    "shot",
    "camera",
    "angle",
    "footage",
    "b roll",
    "film",
    "editing",
    "storytelling",
    "script",
    "director",
    "lighting",
    "framing",
    "composition",
    "color",
    "documentary",
    "production",
    "scene",
    "premiere",
    "post production"
  ],
  "photography": [
    "shot",
    "camera",
    "angle",
    "composition",
    "lighting",
    "framing",
    "lens",
    "aperture",
    "depth of field",
    "color"
  ],
  "photo": [
    "shot",
    "camera",
    "angle",
    "composition",
    "lighting",
    "framing",
    "lens",
    "aperture",
    "depth of field",
    "color"
  ],
  "photos": [
    "shot",
    "camera",
    "angle",
    "composition",
    "lighting",
    "framing",
    "lens",
    "aperture",
    "depth of field",
    "color"
  ],
  "ux": [
    "interface",
    "layout",
    "components",
    "design system",
    "interaction",
    "accessibility",
    "usability",
    "user research"
  ],
  "app": [
    "mobile",
    "interface",
    "ux",
    "user experience",
    "onboarding",
    "retention",
    "ui",
    "product"
  ],
  "presentation": [
    "slide",
    "deck",
    "talk",
    "audience",
    "narrative",
    "visual",
    "storytelling",
    "speaker"
  ],
  "slide": [
    "slide",
    "deck",
    "talk",
    "audience",
    "narrative",
    "visual",
    "storytelling",
    "speaker"
  ],
  "deck": [
    "slide",
    "deck",
    "talk",
    "audience",
    "narrative",
    "visual",
    "storytelling",
    "speaker"
  ],
  "newsletter": [
    "email",
    "subject",
    "copy",
    "sequence",
    "audience",
    "subscriber",
    "open rate",
    "deliverability"
  ],
  "growth": [
    "funnel",
    "conversion",
    "retention",
    "acquisition",
    "referral",
    "viral",
    "marketing",
    "experiment"
  ],
  "launch": [
    "go to market",
    "announcement",
    "beta",
    "release",
    "positioning",
    "campaign",
    "rollout"
  ],
  "pricing": [
    "price",
    "tier",
    "value metric",
    "cost",
    "margin",
    "discount",
    "revenue",
    "packaging"
  ],
  "investor": [
    "fundraise",
    "pitch deck",
    "valuation",
    "cap table",
    "term sheet",
    "due diligence"
  ],
  "pitch": [
    "deck",
    "narrative",
    "hook",
    "problem",
    "solution",
    "traction",
    "ask"
  ],
  "hr": [
    "hiring",
    "recruit",
    "interview",
    "onboarding",
    "performance",
    "compensation",
    "retention"
  ],
  "hiring": [
    "recruit",
    "interview",
    "candidate",
    "job description",
    "scorecard",
    "offer",
    "onboarding"
  ],
  "contract": [
    "clause",
    "termination",
    "liability",
    "indemnity",
    "confidentiality",
    "agreement",
    "party"
  ],
  "medical": [
    "health",
    "diagnosis",
    "treatment",
    "patient",
    "clinical",
    "symptom",
    "dosage"
  ],
  "nutrition": [
    "diet",
    "protein",
    "calorie",
    "meal",
    "macro",
    "weight",
    "supplement",
    "fiber",
    "hydration"
  ],
  "fitness": [
    "workout",
    "training",
    "exercise",
    "strength",
    "cardio",
    "muscle",
    "program",
    "progression",
    "recovery"
  ],
  "education": [
    "teaching",
    "learn",
    "curriculum",
    "lesson",
    "course",
    "student",
    "practice",
    "explain"
  ],
  "game design": [
    "gameplay",
    "mechanic",
    "level design",
    "player",
    "loop",
    "quest",
    "enemy",
    "balance",
    "progression"
  ],
  "level design": [
    "gameplay",
    "layout",
    "pacing",
    "player",
    "challenge",
    "flow",
    "encounter",
    "game design",
    "level"
  ],
  "3d model": [
    "model",
    "mesh",
    "geometry",
    "material",
    "texture",
    "lighting",
    "three.js",
    "blender",
    "render"
  ],
  "3d art": [
    "model",
    "mesh",
    "geometry",
    "material",
    "texture",
    "lighting",
    "render",
    "blender",
    "sculpt"
  ],
  "motion graphics": [
    "animation",
    "keyframe",
    "easing",
    "transition",
    "remotion",
    "gsap",
    "title",
    "kinetic"
  ],
  "ui design": [
    "interface",
    "ux",
    "layout",
    "components",
    "design system",
    "interaction",
    "accessibility"
  ],
  "icon": [
    "symbol",
    "glyph",
    "vector",
    "svg",
    "logo",
    "pixel",
    "grid"
  ],
  "resume": [
    "cv",
    "career",
    "job",
    "experience",
    "skills",
    "application",
    "interview",
    "cover letter"
  ],
  "interview": [
    "question",
    "answer",
    "candidate",
    "assessment",
    "behavioral",
    "technical",
    "hiring"
  ],
  "essay": [
    "thesis",
    "argument",
    "evidence",
    "paragraph",
    "outline",
    "draft",
    "citation"
  ],
  "book": [
    "chapter",
    "plot",
    "character",
    "arc",
    "scene",
    "pacing",
    "dialogue",
    "world"
  ],
  "novel": [
    "chapter",
    "plot",
    "character",
    "arc",
    "scene",
    "pacing",
    "dialogue",
    "world"
  ],
  "screenplay": [
    "script",
    "scene",
    "dialogue",
    "character",
    "beat",
    "structure",
    "pacing"
  ],
  "podcast": [
    "host",
    "guest",
    "episode",
    "segments",
    "hook",
    "sponsor",
    "show notes"
  ],
  "community": [
    "forum",
    "discord",
    "telegram",
    "member",
    "engagement",
    "moderation",
    "onboarding"
  ],
  "social": [
    "post",
    "platform",
    "audience",
    "engagement",
    "hashtag",
    "algorithm",
    "video",
    "creator",
    "content"
  ],
  "influencer": [
    "creator",
    "audience",
    "engagement",
    "platform",
    "brand",
    "content",
    "rate"
  ],
  "brand voice": [
    "tone",
    "style",
    "messaging",
    "positioning",
    "copy",
    "guidelines"
  ],
  "copywriting": [
    "headline",
    "subhead",
    "cta",
    "sales page",
    "email",
    "ad",
    "copy",
    "tone"
  ],
  "seo content": [
    "keyword",
    "search intent",
    "outline",
    "internal link",
    "meta description",
    "ranking"
  ],
  "analytics": [
    "metrics",
    "dashboard",
    "funnel",
    "retention",
    "cohort",
    "conversion",
    "kpi"
  ],
  "data analysis": [
    "dataset",
    "query",
    "visualization",
    "insight",
    "metric",
    "clean",
    "aggregate"
  ],
  "a/b test": [
    "experiment",
    "variant",
    "control",
    "significance",
    "sample size",
    "hypothesis"
  ],
  "growth hacking": [
    "funnel",
    "referral",
    "loop",
    "viral",
    "experiment",
    "retention"
  ],
  "saas metrics": [
    "mrr",
    "arr",
    "ltv",
    "cac",
    "churn",
    "activation",
    "nrr",
    "unit economics"
  ],
  "unit economics": [
    "ltv",
    "cac",
    "payback",
    "margin",
    "contribution",
    "cohort",
    "arr",
    "mrr",
    "churn"
  ],
  "fintech": [
    "payment",
    "banking",
    "kyc",
    "aml",
    "compliance",
    "ledger",
    "settlement"
  ],
  "real estate": [
    "property",
    "listing",
    "mortgage",
    "rent",
    "cap rate",
    "roi",
    "tenant"
  ],
  "legal tech": [
    "contract",
    "discovery",
    "e discovery",
    "compliance",
    "patent",
    "filing"
  ],
  "medtech": [
    "clinical",
    "patient",
    "hipaa",
    "trial",
    "diagnosis",
    "device"
  ],
  "robotics": [
    "actuator",
    "sensor",
    "kinematics",
    "control",
    "simulation",
    "ros"
  ],
  "space": [
    "orbit",
    "propulsion",
    "telescope",
    "mission",
    "payload",
    "launch"
  ],
  "astrology": [
    "chart",
    "sign",
    "transit",
    "planet",
    "horoscope",
    "natal",
    "retrograde"
  ],
  "tarot": [
    "card",
    "spread",
    "reading",
    "interpret",
    "symbol",
    "suit"
  ],
  "meditation": [
    "mindfulness",
    "breathing",
    "focus",
    "calm",
    "routine",
    "awareness",
    "sitting"
  ],
  "breathwork": [
    "breathing",
    "box breathing",
    "coherence",
    "pranayama",
    "calm",
    "focus",
    "retention"
  ],
  "spirituality": [
    "meaning",
    "practice",
    "presence",
    "ritual",
    "belief",
    "purpose"
  ],
  "philosophy": [
    "ethics",
    "epistemology",
    "metaphysics",
    "logic",
    "argument",
    "ontology"
  ],
  "history": [
    "timeline",
    "era",
    "empire",
    "revolution",
    "cause",
    "consequence"
  ],
  "astronomy": [
    "star",
    "galaxy",
    "orbit",
    "light year",
    "redshift",
    "telescope"
  ],
  "biology": [
    "cell",
    "gene",
    "protein",
    "organism",
    "evolution",
    "ecology"
  ],
  "chemistry": [
    "molecule",
    "reaction",
    "compound",
    "bond",
    "acid",
    "catalyst"
  ],
  "physics": [
    "quantum",
    "relativity",
    "energy",
    "momentum",
    "field",
    "particle"
  ],
  "mathematics": [
    "theorem",
    "proof",
    "algebra",
    "geometry",
    "calculus",
    "set",
    "proof"
  ],
  "economics": [
    "supply",
    "demand",
    "inflation",
    "gdp",
    "market",
    "incentive",
    "scarcity"
  ],
  "psychology": [
    "behavior",
    "cognitive",
    "motivation",
    "habit",
    "attachment",
    "bias"
  ],
  "neuroscience": [
    "neuron",
    "brain",
    "neurotransmitter",
    "cortisol",
    "dopamine",
    "plasticity"
  ],
  "nutrition science": [
    "protein",
    "metabolism",
    "micronutrient",
    "calorie",
    "macro",
    "fiber"
  ],
  "productivity": [
    "system",
    "workflow",
    "focus",
    "habit",
    "procrastination",
    "deep work"
  ],
  "leadership": [
    "team",
    "delegation",
    "feedback",
    "culture",
    "trust",
    "decision",
    "1 on 1",
    "hiring"
  ],
  "management": [
    "okr",
    "roadmap",
    "stakeholder",
    "process",
    "resource",
    "delegation"
  ],
  "project management": [
    "scope",
    "milestone",
    "gantt",
    "critical path",
    "stakeholder",
    "risk"
  ],
  "agile": [
    "sprint",
    "backlog",
    "kanban",
    "scrum",
    "velocity",
    "retro"
  ],
  "writing a novel": [
    "chapter",
    "plot",
    "character",
    "arc",
    "scene",
    "pacing",
    "dialogue",
    "world"
  ],
  "screenwriting": [
    "script",
    "scene",
    "dialogue",
    "character",
    "beat",
    "structure",
    "pacing"
  ],
  "making a youtube video": [
    "cinematography",
    "cinema",
    "shot",
    "camera",
    "angle",
    "footage",
    "b roll",
    "film",
    "editing",
    "storytelling",
    "script",
    "director",
    "lighting",
    "framing",
    "composition",
    "color",
    "documentary",
    "production",
    "scene",
    "premiere",
    "post production",
    "youtube",
    "thumbnail",
    "retention",
    "hook",
    "script",
    "edit",
    "voiceover"
  ],
  "making a commercial": [
    "cinematography",
    "cinema",
    "shot",
    "camera",
    "angle",
    "footage",
    "b roll",
    "film",
    "editing",
    "storytelling",
    "script",
    "director",
    "lighting",
    "framing",
    "composition",
    "color",
    "documentary",
    "production",
    "scene",
    "premiere",
    "post production",
    "advertisement",
    "marketing",
    "campaign",
    "brand",
    "ugc",
    "creative",
    "promo",
    "video"
  ],
  "making content": [
    "copy",
    "writing",
    "blog",
    "post",
    "article",
    "script",
    "storytelling",
    "video",
    "marketing",
    "creative"
  ],
  "making a game": [
    "gameplay",
    "mechanic",
    "level design",
    "player",
    "loop",
    "quest",
    "enemy",
    "balance",
    "progression"
  ],
  "building an app": [
    "mobile",
    "interface",
    "ux",
    "user experience",
    "onboarding",
    "retention",
    "ui",
    "product"
  ],
  "starting a business": [
    "company",
    "strategy",
    "operations",
    "market",
    "revenue",
    "team",
    "process",
    "pricing",
    "profit",
    "customer"
  ],
  "learning a language": [
    "vocabulary",
    "grammar",
    "immersion",
    "fluency",
    "practice",
    "conversation",
    "pronunciation"
  ],
  "getting fit": [
    "workout",
    "training",
    "exercise",
    "strength",
    "cardio",
    "muscle",
    "program",
    "health"
  ],
  "cooking": [
    "recipe",
    "ingredient",
    "technique",
    "heat",
    "season",
    "knife",
    "meal prep"
  ],
  "travel": [
    "itinerary",
    "route",
    "budget",
    "booking",
    "packing",
    "local",
    "guide",
    "flight",
    "hotel"
  ],
  "money management": [
    "budget",
    "savings",
    "debt",
    "investing",
    "emergency fund",
    "cash flow"
  ],
  "deliverability": [
    "email",
    "inbox",
    "subject",
    "newsletter",
    "open rate",
    "spam",
    "authentication",
    "sender"
  ],
  "level": [
    "gameplay",
    "layout",
    "pacing",
    "player",
    "challenge",
    "flow",
    "game design"
  ],
  "battle royale": [
    "gameplay",
    "multiplayer",
    "squad",
    "loot",
    "zone",
    "mechanic",
    "game design",
    "progression",
    "battle"
  ],
  "multiplayer": [
    "netcode",
    "lobby",
    "matchmaking",
    "player",
    "squad",
    "realtime",
    "server",
    "latency"
  ],
  "onboarding": [
    "first run",
    "activation",
    "tutorial",
    "retention",
    "user experience",
    "app",
    "signup",
    "welcome"
  ],
  "user experience": [
    "interface",
    "ux",
    "usability",
    "flow",
    "onboarding",
    "user research",
    "wireframe"
  ],
  "freecodecamp": [
    "learn",
    "course",
    "curriculum",
    "practice",
    "project",
    "tutorial",
    "certification"
  ],
  "email marketing": [
    "newsletter",
    "subject",
    "sequence",
    "open rate",
    "audience",
    "copy",
    "deliverability",
    "cta"
  ],
  "cold outreach": [
    "sales",
    "email",
    "prospect",
    "lead",
    "sequence",
    "pitch",
    "objection",
    "follow up"
  ],
  "saas": [
    "mrr",
    "arr",
    "ltv",
    "cac",
    "churn",
    "activation",
    "nrr",
    "unit economics",
    "subscription",
    "pricing"
  ],
  "subscription": [
    "mrr",
    "arr",
    "churn",
    "retention",
    "plan",
    "tier",
    "renewal",
    "pricing",
    "billing"
  ],
  "payment": [
    "stripe",
    "checkout",
    "subscription",
    "invoice",
    "billing",
    "usdc",
    "wallet",
    "x402"
  ],
  "invoice": [
    "billing",
    "payment",
    "stripe",
    "tax",
    "due date",
    "overdue",
    "receipt"
  ],
  "budget": [
    "spend",
    "cost",
    "allocation",
    "savings",
    "forecast",
    "runway",
    "burn",
    "plan"
  ],
  "savings": [
    "emergency fund",
    "interest",
    "compound",
    "goal",
    "monthly",
    "budget"
  ],
  "investing": [
    "portfolio",
    "allocation",
    "risk",
    "returns",
    "diversification",
    "etf",
    "index",
    "dividend",
    "rebalance"
  ],
  "retirement": [
    "401k",
    "ira",
    "pension",
    "social security",
    "withdrawal",
    "compound",
    "portfolio"
  ],
  "insurance": [
    "premium",
    "deductible",
    "coverage",
    "claim",
    "policy",
    "liability"
  ],
  "cover letter": [
    "resume",
    "cv",
    "job",
    "application",
    "hiring",
    "role",
    "company"
  ],
  "behavioral interview": [
    "interview",
    "question",
    "answer",
    "situation",
    "task",
    "action",
    "result",
    "star"
  ],
  "negotiation": [
    "salary",
    "offer",
    "counter",
    "leverage",
    "batna",
    "deadline",
    "comp"
  ],
  "remote work": [
    "async",
    "communication",
    "timezone",
    "deep work",
    "burnout",
    "boundary"
  ],
  "productivity system": [
    "second brain",
    "capture",
    "weekly review",
    "zettelkasten",
    "task",
    "calendar",
    "focus"
  ],
  "second brain": [
    "note",
    "zettelkasten",
    "capture",
    "pkm",
    "obsidian",
    "link",
    "graph",
    "retrieval"
  ],
  "note taking": [
    "obsidian",
    "markdown",
    "zettelkasten",
    "capture",
    "link",
    "tag",
    "pkm",
    "vault"
  ],
  "learning": [
    "study",
    "course",
    "practice",
    "spaced repetition",
    "active recall",
    "curriculum",
    "feedback"
  ],
  "spaced repetition": [
    "flashcard",
    "anki",
    "memory",
    "review",
    "interval",
    "retention",
    "learning"
  ],
  "language learning": [
    "vocabulary",
    "grammar",
    "immersion",
    "fluency",
    "practice",
    "conversation",
    "pronunciation"
  ],
  "sleep": [
    "circadian",
    "rem",
    "insomnia",
    "routine",
    "caffeine",
    "recovery",
    "wind down"
  ],
  "mental health": [
    "anxiety",
    "depression",
    "therapy",
    "coping",
    "mindset",
    "burnout",
    "support"
  ],
  "parenting": [
    "child",
    "development",
    "education",
    "discipline",
    "routine",
    "bond",
    "toddler"
  ],
  "pets": [
    "dog",
    "cat",
    "training",
    "nutrition",
    "vet",
    "behavior",
    "grooming"
  ],
  "diy": [
    "build",
    "tool",
    "material",
    "measure",
    "tutorial",
    "project",
    "repair"
  ],
  "recipes": [
    "recipe",
    "ingredient",
    "technique",
    "heat",
    "season",
    "knife",
    "meal prep"
  ],
  "wine": [
    "tasting",
    "vintage",
    "terroir",
    "grape",
    "cellar",
    "pairing",
    "sommelier"
  ],
  "coffee": [
    "roast",
    "grind",
    "espresso",
    "brewing",
    "bean",
    "pour over",
    "barista"
  ],
  "guitar": [
    "chord",
    "fret",
    "scale",
    "strum",
    "practice",
    "capo",
    "tuning",
    "song"
  ],
  "music production": [
    "mix",
    "master",
    "daw",
    "arrangement",
    "reverb",
    "compression",
    "midi",
    "synth"
  ],
  "drawing": [
    "sketch",
    "perspective",
    "anatomy",
    "proportion",
    "shading",
    "composition",
    "gesture"
  ],
  "painting": [
    "canvas",
    "brush",
    "palette",
    "layer",
    "impasto",
    "underpainting",
    "composition"
  ],
  "sculpture": [
    "clay",
    "chisel",
    "form",
    "anatomy",
    "surface",
    "armature",
    "kiln"
  ],
  "architecture": [
    "elevation",
    "plan",
    "section",
    "structure",
    "zoning",
    "material",
    "scale",
    "facade"
  ],
  "fashion": [
    "silhouette",
    "fabric",
    "drape",
    "color",
    "trend",
    "styling",
    "wardrobe"
  ],
  "interior design": [
    "layout",
    "palette",
    "furniture",
    "lighting",
    "flow",
    "zone",
    "mood"
  ],
  "3d modeling": [
    "mesh",
    "vertex",
    "polygon",
    "uv",
    "subdivision",
    "retopology",
    "rig"
  ],
  "blender": [
    "mesh",
    "modifier",
    "material",
    "node",
    "render",
    "rig",
    "animation"
  ],
  "unreal": [
    "blueprint",
    "actor",
    "material",
    "niagara",
    "c++",
    "subsystem",
    "level"
  ],
  "unity": [
    "c#",
    "prefab",
    "scriptable object",
    "coroutine",
    "component",
    "shader",
    "scene"
  ],
  "web design": [
    "layout",
    "grid",
    "type scale",
    "color",
    "component",
    "responsive",
    "spacing",
    "typography"
  ],
  "ui ux": [
    "wireframe",
    "prototype",
    "user research",
    "flow",
    "information architecture",
    "usability"
  ],
  "typography": [
    "type scale",
    "kerning",
    "leading",
    "font pairing",
    "hierarchy",
    "serif",
    "sans"
  ],
  "color theory": [
    "hue",
    "saturation",
    "lightness",
    "complementary",
    "triadic",
    "analogous",
    "contrast",
    "palette"
  ],
  "logo design": [
    "symbol",
    "wordmark",
    "negative space",
    "grid",
    "scalability",
    "monogram",
    "brand"
  ],
  "brand identity": [
    "logo",
    "palette",
    "typography",
    "voice",
    "guidelines",
    "brand",
    "system"
  ],
  "copy": [
    "headline",
    "subhead",
    "cta",
    "sales page",
    "email",
    "ad",
    "tone",
    "word"
  ],
  "content strategy": [
    "pillar",
    "calendar",
    "funnel",
    "seo",
    "distribution",
    "editorial",
    "audience"
  ],
  "content calendar": [
    "frequency",
    "cadence",
    "theme",
    "channel",
    "publish",
    "schedule"
  ],
  "social strategy": [
    "platform",
    "cadence",
    "format",
    "hook",
    "cta",
    "engagement",
    "creator"
  ],
  "influencer marketing": [
    "creator",
    "campaign",
    "rate card",
    "deliverable",
    "audience",
    "roi",
    "ugc"
  ],
  "ugc": [
    "creator",
    "testimonial",
    "review",
    "raw footage",
    "hook",
    "script",
    "brand",
    "usage rights"
  ],
  "video script": [
    "hook",
    "body",
    "cta",
    "scene",
    "b roll",
    "voiceover",
    "caption"
  ],
  "explainer video": [
    "problem",
    "solution",
    "demo",
    "proof",
    "cta",
    "motion",
    "caption"
  ],
  "shorts": [
    "hook",
    "vertical",
    "loop",
    "punchline",
    "subtitle",
    "trend",
    "sound"
  ],
  "thumbnail": [
    "curiosity",
    "contrast",
    "face",
    "text",
    "rule of thirds",
    "color"
  ],
  "newsletter growth": [
    "subscriber",
    "open rate",
    "referral",
    "lead magnet",
    "sequence",
    "segment"
  ],
  "webinar": [
    "agenda",
    "replay",
    "lead magnet",
    "attendee",
    "follow up",
    "offer"
  ],
  "cold email": [
    "subject",
    "personalize",
    "short",
    "cta",
    "sequence",
    "bounce",
    "prospect"
  ],
  "affiliate": [
    "commission",
    "attribution",
    "coupon",
    "banner",
    "recruit",
    "payout"
  ],
  "dropshipping": [
    "supplier",
    "fulfillment",
    "shipping",
    "margin",
    "listing",
    "ads"
  ],
  "amazon fba": [
    "listing",
    "keyword",
    "review",
    "fulfillment",
    "inventory",
    "buy box"
  ],
  "etsy": [
    "listing",
    "keyword",
    "shipping",
    "handmade",
    "variation",
    "shop"
  ],
  "shopify": [
    "theme",
    "product",
    "checkout",
    "seo",
    "analytics",
    "app",
    "subscription"
  ],
  "woocommerce": [
    "product",
    "order",
    "tax",
    "shipping",
    "plugin",
    "checkout"
  ],
  "web3": [
    "token",
    "wallet",
    "nft",
    "defi",
    "staking",
    "bridge",
    "contract",
    "gas"
  ],
  "nft": [
    "mint",
    "collection",
    "metadata",
    "trait",
    "rarity",
    "floor",
    "royalty",
    "listing"
  ],
  "smart contract": [
    "solidity",
    "audit",
    "gas",
    "storage",
    "reentrancy",
    "upgrade",
    "proxy"
  ],
  "trading bot": [
    "signal",
    "entry",
    "exit",
    "stop loss",
    "position sizing",
    "backtest",
    "exchange",
    "slippage"
  ],
  "day trading": [
    "session",
    "scan",
    "entry",
    "exit",
    "stop loss",
    "liquidity",
    "r multiple",
    "risk"
  ],
  "swing trading": [
    "trend",
    "support",
    "resistance",
    "chart",
    "multi day",
    "position",
    "risk"
  ],
  "technical analysis": [
    "chart",
    "indicator",
    "support",
    "resistance",
    "trend",
    "pattern",
    "volume",
    "rsi",
    "macd"
  ],
  "fundamental analysis": [
    "revenue",
    "earnings",
    "valuation",
    "balance sheet",
    "growth",
    "moat",
    "cash flow"
  ],
  "options trading": [
    "call",
    "put",
    "strike",
    "expiry",
    "implied volatility",
    "greeks",
    "premium",
    "covered"
  ],
  "day trading setup": [
    "session",
    "scan",
    "entry",
    "exit",
    "stop loss",
    "liquidity",
    "r multiple",
    "risk"
  ],
  "risk management": [
    "position size",
    "stop loss",
    "drawdown",
    "kelly",
    "portfolio",
    "exposure",
    "correlation"
  ]
};
const STOP = new Set(["a", "about", "after", "all", "also", "am", "an", "and", "any", "are", "as", "at", "be", "because", "been", "before", "being", "between", "but", "by", "can", "could", "did", "do", "does", "during", "else", "for", "from", "had", "has", "have", "he", "here", "how", "i", "if", "in", "into", "is", "it", "its", "just", "many", "may", "might", "more", "most", "much", "must", "my", "no", "not", "of", "on", "once", "only", "or", "other", "our", "out", "over", "own", "same", "she", "should", "some", "such", "than", "that", "the", "their", "then", "there", "these", "they", "this", "those", "through", "to", "until", "up", "very", "was", "we", "were", "what", "when", "where", "which", "while", "who", "whom", "why", "will", "with", "would", "yes", "you", "your"]);

function tokenize(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9\s'\-]/g, ' ').split(/\s+/)
    .filter(function (t) { return t && STOP.has(t) === false && t.length > 1; });
}

function expandQuery(query) {
  const q = String(query || '').toLowerCase();
  const out = new Set(tokenize(q));
  for (const trigger of Object.keys(CONCEPTS)) {
    if (q.indexOf(trigger) !== -1) {
      for (const t of CONCEPTS[trigger]) {
        for (const w of String(t).split(/\s+/)) { if (w && !STOP.has(w)) out.add(w); }
      }
    }
  }
  return Array.from(out);
}

module.exports = { CONCEPTS: CONCEPTS, STOP: STOP, tokenize: tokenize, expandQuery: expandQuery };