const Storage = {
  DEFAULT_CONFIG: {
    includeKeywords: [],
    excludeTitleKeywords: [],
    locationKeywords: [],
    excludeCompanyKeywords: [],
    experienceYears: null,
    educationLevels: [],
    aiScreeningEnabled: false,
    aiEndpoint: "https://api.openai.com/v1/chat/completions",
    aiModel: "gpt-4o-mini",
    aiApiKey: "",
    aiResumeText: "",
    aiPrompt: "",
    salaryMin: null,
    salaryMax: null,
    matchSalaryUnknown: true,
    activityStatus: ["不限"],
    skipProcessed: true,
    autoSendResume: false,
    dailyLimit: 200,
    intervalMin: 3,
    intervalMax: 5,
    showNotification: false,
  },
  _getToday() {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  },
  DEFAULT_STATE: {
    isRunning: false,
    todayDate: "",
    todayCount: 0,
    skippedCount: 0,
    totalAllTime: 0,
    todayResumeCount: 0,
    totalResumeCount: 0,
    pausedOnCaptcha: false,
    sentResumeHRs: [],
  },
  async getConfig() {
    const result = await chrome.storage.local.get({
      config: this.DEFAULT_CONFIG,
    });
    return { ...this.DEFAULT_CONFIG, ...result.config };
  },
  async saveConfig(config) {
    await chrome.storage.local.set({ config });
  },
  async getState() {
    const result = await chrome.storage.local.get({
      state: this.DEFAULT_STATE,
    });
    const state = { ...this.DEFAULT_STATE, ...result.state };
    const today = this._getToday();
    if (state.todayDate !== today) {
      state.todayDate = today;
      state.todayCount = 0;
      state.skippedCount = 0;
      state.todayResumeCount = 0;
      await this.saveState(state);
    }
    return state;
  },
  async saveState(state) {
    await chrome.storage.local.set({ state });
  },
  async updateState(patch) {
    const state = await this.getState();
    Object.assign(state, patch);
    await this.saveState(state);
    return state;
  },
  async hasSentResumeHR(id) {
    return (await this.getState()).sentResumeHRs?.includes(id) || false;
  },
  async addSentResumeHR(id) {
    const state = await this.getState();
    state.sentResumeHRs ||= [];
    if (!state.sentResumeHRs.includes(id)) {
      state.sentResumeHRs.push(id);
      if (state.sentResumeHRs.length > 500)
        state.sentResumeHRs = state.sentResumeHRs.slice(-500);
      await this.saveState(state);
    }
  },
  async initToday() {
    const today = this._getToday();
    const state = await this.getState();
    if (state.todayDate !== today) {
      state.todayDate = today;
      state.todayCount = 0;
      state.skippedCount = 0;
      state.todayResumeCount = 0;
      await this.saveState(state);
    }
    return state;
  },
  async bumpResumeStats() {
    const state = await this.getState();
    state.todayResumeCount = (state.todayResumeCount || 0) + 1;
    state.totalResumeCount = (state.totalResumeCount || 0) + 1;
    await this.saveState(state);
    return state;
  },
};

if (typeof self !== "undefined") self.Storage = Storage;
