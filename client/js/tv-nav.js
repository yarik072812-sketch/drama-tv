/**
 * TV Navigation Module
 * Handles D-pad / Arrow key navigation for VIDAA TV remote
 * Implements spatial navigation with focus management
 */

class TVNavigation {
  constructor() {
    this.currentFocus = null;
    this.focusableSelectors = [
      'button:not(:disabled)',
      'a[href]',
      'input:not(:disabled)',
      '[tabindex]:not([tabindex="-1"])',
      '.card',
      '.episode-btn',
      '.voice-item',
      '.filter-btn',
      '.hint-btn',
      '.nav-btn'
    ];
    this.keyMap = {
      'ArrowUp': 'up',
      'ArrowDown': 'down',
      'ArrowLeft': 'left',
      'ArrowRight': 'right',
      'Enter': 'select',
      'Escape': 'back',
      'Backspace': 'back'
    };
    this.init();
  }

  init() {
    document.addEventListener('keydown', (e) => this.handleKey(e));

    // Enable mouse fallback for testing (только focus, не клик — клик обрабатывается сам)
    document.addEventListener('click', (e) => {
      const focusable = e.target.closest(this.focusableSelectors.join(','));
      if (focusable) {
        this.setFocus(focusable);
      }
    }, { capture: true });

    // Initial focus
    setTimeout(() => this.setInitialFocus(), 500);
  }

  getAllFocusable() {
    return Array.from(document.querySelectorAll(this.focusableSelectors.join(',')))
      .filter(el => el.offsetParent !== null); // Only visible elements
  }

  setFocus(element) {
    if (!element) return;

    // Remove focused class from previous
    if (this.currentFocus) {
      this.currentFocus.classList.remove('focused');
    }

    this.currentFocus = element;
    element.classList.add('focused');

    // Scroll into view if needed
    element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });

    // Dispatch custom event
    element.dispatchEvent(new CustomEvent('tv-nav-focus', { bubbles: true }));
  }

  setInitialFocus() {
    const focusable = this.getAllFocusable();
    if (focusable.length > 0) {
      this.setFocus(focusable[0]);
    }
  }

  handleKey(event) {
    const direction = this.keyMap[event.key];
    if (!direction) return;

    // Не блокируем навигацию в текстовых полях (стрелки для курсора)
    const isInput = event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA';

    if (isInput) {
      if (direction === 'back' && !event.target.value) {
        event.preventDefault();
        this.handleBack();
      }
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (direction === 'back') {
      this.handleBack();
      return;
    }

    if (direction === 'select') {
      this.handleSelect();
      return;
    }

    this.navigate(direction);
  }

  navigate(direction) {
    const focusable = this.getAllFocusable();
    if (focusable.length === 0) return;

    if (!this.currentFocus) {
      this.setFocus(focusable[0]);
      return;
    }

    const current = this.currentFocus;
    const currentRect = current.getBoundingClientRect();

    let bestCandidate = null;
    let bestScore = Infinity;

    for (const el of focusable) {
      if (el === current) continue;

      const rect = el.getBoundingClientRect();
      const score = this.calculateScore(currentRect, rect, direction);

      if (score !== null && score < bestScore) {
        bestScore = score;
        bestCandidate = el;
      }
    }

    if (bestCandidate) {
      this.setFocus(bestCandidate);
    }
  }

  calculateScore(fromRect, toRect, direction) {
    const fromCenterX = fromRect.left + fromRect.width / 2;
    const fromCenterY = fromRect.top + fromRect.height / 2;
    const toCenterX = toRect.left + toRect.width / 2;
    const toCenterY = toRect.top + toRect.height / 2;

    const dx = toCenterX - fromCenterX;
    const dy = toCenterY - fromCenterY;

    // Check if element is in the correct direction
    const threshold = 10;

    switch (direction) {
      case 'up':
        if (dy > -threshold) return null; // must be above
        break;
      case 'down':
        if (dy < threshold) return null; // must be below
        break;
      case 'left':
        if (dx > -threshold) return null; // must be left
        break;
      case 'right':
        if (dx < threshold) return null; // must be right
        break;
    }

    // Calculate weighted distance
    // Prefer elements that are more aligned in the cross-axis
    const distance = Math.sqrt(dx * dx + dy * dy);
    const alignment = direction === 'up' || direction === 'down'
      ? Math.abs(dx) // penalize horizontal offset for vertical nav
      : Math.abs(dy); // penalize vertical offset for horizontal nav

    return distance + alignment * 0.5;
  }

  handleSelect() {
    if (!this.currentFocus) return;

    // For input fields, allow default behavior (typing)
    if (this.currentFocus.tagName === 'INPUT' || this.currentFocus.tagName === 'TEXTAREA') {
      this.currentFocus.focus();
      return;
    }

    // For buttons/links, click them
    this.currentFocus.click();

    // Dispatch custom event
    this.currentFocus.dispatchEvent(new CustomEvent('tv-nav-select', { bubbles: true }));
  }

  handleBack() {
    // Dispatch back event - app handles the logic
    document.dispatchEvent(new CustomEvent('tv-nav-back', { bubbles: true }));
  }

  // Get currently focused element
  getCurrentFocus() {
    return this.currentFocus;
  }
}

// Global navigation instance
window.tvNav = new TVNavigation();
