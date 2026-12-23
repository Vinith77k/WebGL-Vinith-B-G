export class QuestManager {
  constructor() {
    this.quests = [
      { id: 'ruins', text: 'Enter the Castle Ruins (north)' },
      { id: 'cinderwyrm', text: 'Slay Cinderwyrm, Ash-Born Wyrm' },
      { id: 'obsidian', text: 'Defeat Obsidian Sovereign' },
      { id: 'complete', text: 'The Last Hunt is Complete' },
    ];
    this.index = 0;
    this.questEl = document.getElementById('quest-text');
    this.bannerEl = document.getElementById('message-banner');
    this.bannerTimer = 0;
    this.refresh();
  }

  refresh() {
    if (this.questEl) {
      this.questEl.textContent = this.quests[this.index].text;
    }
  }

  advanceTo(id, bannerText = '') {
    const idx = this.quests.findIndex((q) => q.id === id);
    if (idx > this.index) {
      this.index = idx;
      this.refresh();
      if (bannerText) this.showBanner(bannerText);
    }
  }

  showBanner(text, duration = 2.6) {
    if (!this.bannerEl) return;
    this.bannerEl.textContent = text;
    this.bannerEl.classList.add('show');
    this.bannerTimer = duration;
  }

  update(dt) {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0 && this.bannerEl) {
        this.bannerEl.classList.remove('show');
      }
    }
  }
}
