function qs(root, selector) {
    return (root.querySelector(selector));
}

function setAriaExpanded(el, name, value) {
    el.setAttribute(name, value ? 'true' : 'false');
}

class Dropdown {
    constructor(root, opts = {}) {
        this.root = root;
        this.control = qs(root, '[data-dd-control]');
        this.menu = qs(root, '[data-dd-menu]');
        this.valueEl = qs(root, '[data-dd-value]');
        this.hidden = qs(root, '[data-dd-hidden]');

        this.options = Array.from(
            root.querySelectorAll('.dropdown__option')
        );

        this.onChange =
            typeof opts.onChange === 'function' ? opts.onChange : null;

        this.isOpen = false;
        this.activeIndex = -1;

        this.handleDocClick = this.handleDocClick.bind(this);
        this.handleKeyDown = this.handleKeyDown.bind(this);
    }

    mount() {
        if (!this.control || !this.menu || !this.valueEl) return;

        this.control.addEventListener('click', () => this.toggle());
        this.control.addEventListener('keydown', this.handleKeyDown);
        this.menu.addEventListener('keydown', this.handleKeyDown);

        this.options.forEach((opt, i) => {
            if (!opt.hasAttribute('aria-selected')) {
                opt.setAttribute('aria-selected', 'false');
            }
            opt.addEventListener('click', () => this.selectByIndex(i));
        });

        document.addEventListener('click', this.handleDocClick);

        const preselected = this.options.findIndex(
            o => o.getAttribute('aria-selected') === 'true'
        );

        if (preselected >= 0) {
            this.applySelection(this.options[preselected]);
            this.activeIndex = preselected;
        } else {
            this.root.classList.add('dropdown--placeholder');
        }

        setAriaExpanded(this.control, 'aria-expanded', false);
    }


    open() {
        if (this.isOpen) return;

        this.isOpen = true;
        this.root.classList.add('is-open');
        setAriaExpanded(this.control, 'aria-expanded', true);

        const selectedIndex = this.options.findIndex(
            o => o.getAttribute('aria-selected') === 'true'
        );

        this.activeIndex = selectedIndex >= 0 ? selectedIndex : 0;

        this.menu.focus();
        this.syncActive();
    }

    close() {
        if (!this.isOpen) return;

        this.isOpen = false;
        this.root.classList.remove('is-open');
        setAriaExpanded(this.control, 'aria-expanded', false);
    }

    toggle() {
        this.isOpen ? this.close() : this.open();
    }

    handleDocClick(e) {
        if (!this.root.contains(e.target)) this.close();
    }

    handleKeyDown(e) {
        const key = e.key;

        if (!this.isOpen && (key === 'Enter' || key === ' ' || key === 'ArrowDown')) {
            e.preventDefault();
            this.open();
            return;
        }

        if (!this.isOpen) return;

        if (key === 'Escape') {
            e.preventDefault();
            this.close();
            this.control?.focus();
            return;
        }

        if (key === 'ArrowDown') {
            e.preventDefault();
            this.activeIndex = Math.min(
                this.activeIndex + 1,
                this.options.length - 1
            );
            this.syncActive();
            return;
        }

        if (key === 'ArrowUp') {
            e.preventDefault();
            this.activeIndex = Math.max(this.activeIndex - 1, 0);
            this.syncActive();
            return;
        }

        if (key === 'Enter') {
            e.preventDefault();
            this.selectByIndex(this.activeIndex);
        }
    }

    syncActive() {
        this.options.forEach((opt, i) =>
            opt.classList.toggle('is-active', i === this.activeIndex)
        );

        this.options[this.activeIndex]?.scrollIntoView({
            block: 'nearest',
        });
    }

    selectByIndex(i) {
        const opt = this.options[i];
        if (!opt) return;

        this.applySelection(opt);

        const value = opt.dataset.value || '';
        const text =
            opt.dataset.text ||
            (opt.textContent || '').trim();

        this.close();
        this.control?.focus();

        this.onChange?.({ value, text });
    }

    applySelection(opt) {
        if (!this.valueEl) return;

        this.options.forEach(o => {
            o.setAttribute('aria-selected', 'false');
            o.classList.remove('is-selected');
        });

        opt.setAttribute('aria-selected', 'true');
        opt.classList.add('is-selected');

        const text =
            opt.querySelector('.dropdown__text')?.textContent?.trim() ||
            opt.dataset.text ||
            '';

        this.valueEl.textContent = text;

        this.root.classList.remove('dropdown--placeholder');
        this.root.classList.add('dropdown--filled');

        if (this.hidden) {
            this.hidden.value = opt.dataset.value || '';
        }
    }
}

class SelectPageController {
    constructor(root) {
        this.root = root;
        this.titleEl = qs(root, '[data-title]');
        this.baseTitle = this.titleEl
            ? (this.titleEl.textContent || '').trim()
            : '';

        this.dropdowns = [];
    }

    mount() {
        if (!this.titleEl) return;

        const dropdownRoots = Array.from(
            this.root.querySelectorAll('[data-dd]')
        );

        dropdownRoots.forEach(ddRoot => {
            const behavior = ddRoot.dataset.behavior || '';

            const dropdown = new Dropdown(ddRoot, {
                onChange: ({ value, text }) => {
                    if (behavior === 'append-value-to-title') {
                        this.titleEl.textContent =
                            value
                                ? `${this.baseTitle} ${value}`
                                : this.baseTitle;
                    }

                    if (behavior === 'alert-text') {
                        window.alert(text);
                    }
                },
            });

            dropdown.mount();
            this.dropdowns.push(dropdown);
        });

        const first = dropdownRoots.find(
            r => r.dataset.behavior === 'append-value-to-title'
        );

        if (first) {
            const dd = this.dropdowns.find(d => d.root === first);
            if (dd) {
                const sel = dd.getSelected();
                this.titleEl.textContent = sel.value
                    ? `${this.baseTitle} ${sel.value}`
                    : this.baseTitle;
            }
        }
    }
}

function initSelectPages() {
    document
        .querySelectorAll('[data-module="select-page"]')
        .forEach(root => {
            new SelectPageController(root).mount();
        });
}

initSelectPages();
