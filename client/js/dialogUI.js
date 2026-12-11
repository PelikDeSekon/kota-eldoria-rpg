/**
 * Retro RPG NPC Dialog Box Controller (local to current player).
 * Renders large procedural pixel portraits, typewriter text animation,
 * clickable + number-key branching dialogue choices, and free-text AI/Persona chat.
 */

export class DialogUI {
  constructor({ atlas, onClose, getPlayerName }) {
    this.atlas = atlas;
    this.onClose = onClose;
    this.getPlayerName = getPlayerName;

    this.root = document.getElementById('npc-dialog');
    this.portraitCanvas = document.getElementById('npc-portrait-canvas');
    this.portraitCtx = this.portraitCanvas.getContext('2d');
    this.nameEl = document.getElementById('npc-name');
    this.roleEl = document.getElementById('npc-role');
    this.sourceBadgeEl = document.getElementById('npc-source-badge');
    this.textEl = document.getElementById('npc-dialog-text');
    this.choicesEl = document.getElementById('npc-choices');
    this.formEl = document.getElementById('npc-free-form');
    this.inputEl = document.getElementById('npc-free-input');
    this.sendBtn = document.getElementById('npc-send-btn');
    this.closeBtn = document.getElementById('npc-close-btn');

    this.isOpen = false;
    this.activeNpc = null;
    this.currentChoices = [];
    this.historyByNpc = new Map();

    // Typewriter state
    this.fullText = '';
    this.visibleChars = 0;
    this.typeTimer = null;
    this.isTyping = false;
    this.isLoadingReply = false;

    this.bindEvents();
  }

  bindEvents() {
    this.closeBtn.addEventListener('click', () => this.close());

    // Click text panel while typing to reveal entire message immediately
    this.textEl.addEventListener('click', () => {
      if (this.isTyping) this.finishTypingNow();
    });

    this.formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submitFreeText();
    });
  }

  open(npc) {
    if (!npc) return;
    this.activeNpc = npc;
    this.isOpen = true;
    this.isLoadingReply = false;

    this.nameEl.textContent = npc.name;
    this.roleEl.textContent = npc.role;
    this.roleEl.style.borderColor = npc.accentColor || '#d9b26f';
    this.sourceBadgeEl.textContent = 'Dialog Desa';
    this.sourceBadgeEl.dataset.source = 'tree';

    // Render crisp 96x96 procedural pixel portrait
    this.portraitCtx.imageSmoothingEnabled = false;
    this.portraitCtx.clearRect(0, 0, this.portraitCanvas.width, this.portraitCanvas.height);
    const portraitImg = this.atlas.portraits[npc.spriteId];
    if (portraitImg) {
      this.portraitCtx.drawImage(portraitImg, 0, 0, this.portraitCanvas.width, this.portraitCanvas.height);
    }

    this.root.classList.remove('hidden');
    this.inputEl.value = '';
    this.inputEl.disabled = false;
    this.sendBtn.disabled = false;

    this.showNode('start');
  }

  close() {
    if (!this.isOpen) return;
    this.stopTyping();
    this.isOpen = false;
    const closedNpc = this.activeNpc;
    this.activeNpc = null;
    this.currentChoices = [];
    this.root.classList.add('hidden');
    this.inputEl.blur();
    this.onClose?.(closedNpc);
  }

  isInputFocused() {
    return document.activeElement === this.inputEl;
  }

  showNode(nodeKey) {
    if (!this.activeNpc?.dialogueTree) return;
    const node = this.activeNpc.dialogueTree[nodeKey] || this.activeNpc.dialogueTree.start;
    if (!node) return;

    this.sourceBadgeEl.textContent = 'Dialog Desa';
    this.sourceBadgeEl.dataset.source = 'tree';
    this.startTypewriter(node.text, node.choices || []);
  }

  startTypewriter(text, choices = []) {
    this.stopTyping();
    this.fullText = text;
    this.visibleChars = 0;
    this.isTyping = true;
    this.currentChoices = choices;
    this.textEl.textContent = '';
    this.textEl.classList.add('typing');
    this.renderChoices(choices);

    const stepMs = 20;
    this.typeTimer = window.setInterval(() => {
      this.visibleChars += 2;
      if (this.visibleChars >= this.fullText.length) {
        this.finishTypingNow();
      } else {
        this.textEl.textContent = this.fullText.slice(0, this.visibleChars);
      }
    }, stepMs);
  }

  finishTypingNow() {
    this.stopTyping();
    this.visibleChars = this.fullText.length;
    this.textEl.textContent = this.fullText;
    this.textEl.classList.remove('typing');
  }

  stopTyping() {
    if (this.typeTimer) {
      window.clearInterval(this.typeTimer);
      this.typeTimer = null;
    }
    this.isTyping = false;
  }

  renderChoices(choices) {
    this.choicesEl.innerHTML = '';
    choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'npc-choice-btn';
      btn.dataset.choiceIndex = String(idx);

      const numBadge = document.createElement('span');
      numBadge.className = 'choice-num';
      numBadge.textContent = String(idx + 1);

      const labelSpan = document.createElement('span');
      labelSpan.textContent = choice.label;

      btn.appendChild(numBadge);
      btn.appendChild(labelSpan);
      btn.addEventListener('click', () => this.selectChoice(idx));
      this.choicesEl.appendChild(btn);
    });
  }

  selectChoice(index) {
    if (!this.isOpen || this.isLoadingReply) return;
    const choice = this.currentChoices[index];
    if (!choice) return;

    if (choice.next === null || choice.next === undefined) {
      this.close();
      return;
    }

    // Record branching choice into NPC conversation context
    const npcId = this.activeNpc.id;
    const hist = this.historyByNpc.get(npcId) || [];
    hist.push({ sender: 'player', text: choice.label });
    const nextNode = this.activeNpc.dialogueTree?.[choice.next];
    if (nextNode) {
      hist.push({ sender: 'npc', text: nextNode.text });
    }
    this.historyByNpc.set(npcId, hist.slice(-8));

    this.showNode(choice.next);
  }

  async submitFreeText() {
    if (!this.isOpen || !this.activeNpc || this.isLoadingReply) return;
    const question = this.inputEl.value.trim();
    if (!question) return;

    const npc = this.activeNpc;
    this.isLoadingReply = true;
    this.inputEl.value = '';
    this.inputEl.disabled = true;
    this.sendBtn.disabled = true;
    this.stopTyping();

    this.textEl.textContent = `${npc.name} sedang mendengarkan dan berpikir...`;
    this.textEl.classList.add('typing');

    const history = this.historyByNpc.get(npc.id) || [];

    try {
      const res = await fetch('./api/npc-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          npcId: npc.id,
          message: question,
          playerName: this.getPlayerName?.() || 'Petualang',
          history,
        }),
      });

      const rawText = await res.text();
      let data = null;
      try {
        data = JSON.parse(rawText);
      } catch {
        data = null;
      }
      if (!res.ok || !data?.reply) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }

      // Guard if player closed dialog while waiting
      if (!this.isOpen || this.activeNpc?.id !== npc.id) return;

      history.push({ sender: 'player', text: question });
      history.push({ sender: 'npc', text: data.reply });
      this.historyByNpc.set(npc.id, history.slice(-8));

      this.sourceBadgeEl.textContent = data.source === 'gemini' ? 'Gemini AI' : 'Persona NPC';
      this.sourceBadgeEl.dataset.source = data.source || 'persona';

      const followUpChoices = [
        { label: 'Kembali ke topik utama', next: 'start' },
        { label: 'Terima kasih, sampai jumpa!', next: null },
      ];
      this.startTypewriter(data.reply, followUpChoices);
    } catch (err) {
      if (!this.isOpen) return;
      this.startTypewriter(
        `Maaf, sepertinya suara angin terlalu kencang (${err.message}). Coba tanyakan sekali lagi ya!`,
        [
          { label: 'Kembali ke topik utama', next: 'start' },
          { label: 'Tutup dialog', next: null },
        ]
      );
    } finally {
      this.isLoadingReply = false;
      this.inputEl.disabled = false;
      this.sendBtn.disabled = false;
      if (this.isOpen) {
        this.inputEl.focus();
      }
    }
  }
}
