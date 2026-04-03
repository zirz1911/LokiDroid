<template>
  <div class="automation-section">
    <div class="section-header">
      <span class="section-title">🤖 Automation</span>
      <span class="badge">COMING SOON</span>
    </div>

    <div class="features">
      <div class="feature-item">
        <span class="icon">💬</span>
        <div>
          <div class="feat-name">Natural Language Control</div>
          <div class="feat-desc">Type commands like "open Instagram and like the first post"</div>
        </div>
      </div>
      <div class="feature-item">
        <span class="icon">🔴</span>
        <div>
          <div class="feat-name">Macro Recorder</div>
          <div class="feat-desc">Record and replay tap sequences</div>
        </div>
      </div>
      <div class="feature-item">
        <span class="icon">⏰</span>
        <div>
          <div class="feat-name">Scheduled Tasks</div>
          <div class="feat-desc">Run automations on a schedule</div>
        </div>
      </div>
      <div class="feature-item">
        <span class="icon">📱</span>
        <div>
          <div class="feat-name">Multi-Device Parallel</div>
          <div class="feat-desc">Run same task on multiple devices</div>
        </div>
      </div>
    </div>

    <div class="powered-by">
      Powered by DroidRun + Claude AI
    </div>
  </div>
</template>

<style scoped>
.automation-section {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  flex: 1;
}
.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
}
.section-title {
  font-size: 14px;
  font-weight: bold;
  color: var(--accent2);
}
.badge {
  background: rgba(251, 191, 36, 0.15);
  color: var(--yellow);
  border: 1px solid rgba(251, 191, 36, 0.3);
  border-radius: 4px;
  padding: 2px 8px;
  font-size: 10px;
  font-weight: bold;
  letter-spacing: 1px;
}
.features {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.feature-item {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  opacity: 0.7;
}
.icon { font-size: 18px; flex-shrink: 0; margin-top: 2px; }
.feat-name { font-size: 13px; color: var(--text); margin-bottom: 2px; }
.feat-desc { font-size: 11px; color: var(--muted); line-height: 1.4; }
.powered-by {
  margin-top: auto;
  font-size: 11px;
  color: var(--muted);
  text-align: center;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}
</style>
