export type AppLanguage = "en" | "ta";

export const NAV_LABELS: Record<AppLanguage, Record<string, string>> = {
  en: {
    overview: "Overview",
    agents: "AI Command Center",
    warRoom: "Decision War Room",
    inventory: "Inventory",
    finance: "Sales & Finance",
    demand: "Demand Intelligence",
    procurement: "Procurement",
    marketing: "Marketing Studio",
    decisionLab: "Decision Lab",
    copilot: "AI Copilot",
    reports: "Reports",
    settings: "Settings",
  },
  ta: {
    overview: "கண்ணோட்டம்",
    agents: "AI கட்டளை மையம்",
    warRoom: "முடிவுப் போர் அறை",
    inventory: "சரக்கு மேலாண்மை",
    finance: "விற்பனை & நிதி",
    demand: "தேவை நுண்ணறிவு",
    procurement: "கொள்முதல்",
    marketing: "சந்தைப்படுத்தல்",
    decisionLab: "முடிவு ஆய்வகம்",
    copilot: "AI உதவியாளர்",
    reports: "அறிக்கைகள்",
    settings: "அமைப்புகள்",
  },
};

export const UI_COPY: Record<
  AppLanguage,
  {
    runAnalysis: string;
    runningAnalysis: string;
    todaySales: string;
    availableBudget: string;
    lowStock: string;
    inventoryValue: string;
    pendingRecommendations: string;
    searchPlaceholder: string;
    approvePlan: string;
    rejectPlan: string;
    simulationBanner: string;
    askCopilotPlaceholder: string;
  }
> = {
  en: {
    runAnalysis: "Run AI Analysis",
    runningAnalysis: "Analyzing Shop Snapshot...",
    todaySales: "Today's Sales",
    availableBudget: "Available Purchasing Budget",
    lowStock: "Low-Stock Products",
    inventoryValue: "Inventory Value (Cost)",
    pendingRecommendations: "Pending AI Plans",
    searchPlaceholder: "Search products, plans, or navigate...",
    approvePlan: "Approve Plan",
    rejectPlan: "Reject Plan",
    simulationBanner: "Simulation Only — No Business Records Changed",
    askCopilotPlaceholder:
      "Ask about restocking, cash budget, expiring items, or Tamil queries...",
  },
  ta: {
    runAnalysis: "AI பகுப்பாய்வை இயக்கு",
    runningAnalysis: "கடைத் தரவை பகுப்பாய்வு செய்கிறது...",
    todaySales: "இன்றைய விற்பனை",
    availableBudget: "செலவிடக்கூடிய பட்ஜெட்",
    lowStock: "குறைந்த கையிருப்பு பொருட்கள்",
    inventoryValue: "கையிருப்பு மதிப்பு",
    pendingRecommendations: "நிலுவை AI திட்டங்கள்",
    searchPlaceholder: "பொருட்கள் அல்லது பக்கங்களை தேடுங்கள்...",
    approvePlan: "திட்டத்தை அங்கீகரி",
    rejectPlan: "திட்டத்தை நிராகரி",
    simulationBanner: "மாதிரி சோதனை மட்டும் — கடைத் தரவுகள் மாற்றப்படாது",
    askCopilotPlaceholder:
      "இந்த வாரம் என்ன பொருட்கள் வாங்க வேண்டும் எனக் கேளுங்கள்...",
  },
};
