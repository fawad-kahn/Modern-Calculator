

(function() {
    'use strict';

    // ============================================
    // DOM ELEMENTS
    // ============================================
    const displayScreen = document.getElementById('displayScreen');
    const historyExpression = document.getElementById('historyExpression');
    const historyList = document.getElementById('historyList');
    const clearHistoryBtn = document.getElementById('clearHistory');
    const themeToggle = document.getElementById('themeToggle');
    const buttons = document.querySelectorAll('.btn');

    // ============================================
    // CALCULATOR STATE
    // ============================================
    const state = {
        currentValue: '0',
        previousValue: null,
        operator: null,
        waitingForOperand: false,
        expression: '',
        history: [],
        maxHistoryItems: 10,
        errorState: false
    };

    // ============================================
    // CONSTANTS
    // ============================================
    const MAX_DISPLAY_LENGTH = 15;
    const OPERATORS = {
        '+': '+',
        '−': '-',
        '×': '*',
        '÷': '/'
    };

    const KEYBOARD_MAP = {
        '0': '0', '1': '1', '2': '2', '3': '3', '4': '4',
        '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
        '.': '.',
        '+': '+',
        '-': '−',
        '*': '×',
        '/': '÷',
        'Enter': '=',
        '=': '=',
        'Backspace': 'delete',
        'Delete': 'clear',
        'Escape': 'clear',
        '%': '%'
    };

    // ============================================
    // INITIALIZATION
    // ============================================
    function init() {
        loadTheme();
        loadHistory();
        bindEvents();
        updateDisplay();
    }

    // ============================================
    // EVENT BINDING
    // ============================================
    function bindEvents() {
        // Button click events
        buttons.forEach(button => {
            button.addEventListener('click', handleButtonClick);
            button.addEventListener('mousedown', createRipple);
        });

        // Keyboard events
        document.addEventListener('keydown', handleKeyboard);

        // Theme toggle
        themeToggle.addEventListener('click', toggleTheme);

        // Clear history
        clearHistoryBtn.addEventListener('click', clearAllHistory);
    }

    // ============================================
    // BUTTON CLICK HANDLER
    // ============================================
    function handleButtonClick(event) {
        const button = event.currentTarget;
        const action = button.dataset.action;
        const value = button.dataset.value;

        // Add press animation
        button.classList.add('pressing');
        setTimeout(() => button.classList.remove('pressing'), 150);

        // Handle the action
        handleAction(action, value);
    }

    // ============================================
    // RIPPLE EFFECT
    // ============================================
    function createRipple(event) {
        const button = event.currentTarget;
        button.classList.add('ripple');

        setTimeout(() => {
            button.classList.remove('ripple');
            button.classList.add('ripple-end');
            setTimeout(() => button.classList.remove('ripple-end'), 300);
        }, 400);
    }

    // ============================================
    // KEYBOARD SUPPORT
    // ============================================
    function handleKeyboard(event) {
        const key = event.key;

        // Prevent default behavior for calculator keys
        if (['Enter', 'Backspace', 'Delete', 'Escape', '/', '*', '+', '-'].includes(key)) {
            event.preventDefault();
        }

        const mappedAction = KEYBOARD_MAP[key];

        if (!mappedAction) return;

        // Find and highlight the corresponding button
        let targetButton = null;

        if (mappedAction === '=') {
            targetButton = document.querySelector('[data-action="equals"]');
        } else if (mappedAction === 'clear') {
            targetButton = document.querySelector('[data-action="clear"]');
        } else if (mappedAction === 'delete') {
            targetButton = document.querySelector('[data-action="delete"]');
        } else if (mappedAction === '%') {
            targetButton = document.querySelector('[data-action="percent"]');
        } else if (['+', '−', '×', '÷'].includes(mappedAction)) {
            targetButton = document.querySelector(`[data-value="${mappedAction}"]`);
        } else {
            targetButton = document.querySelector(`[data-value="${mappedAction}"]`);
        }

        if (targetButton) {
            targetButton.classList.add('pressing');
            targetButton.click();
            setTimeout(() => targetButton.classList.remove('pressing'), 150);
        }
    }

    // ============================================
    // ACTION HANDLER
    // ============================================
    function handleAction(action, value) {
        // Clear error state on any new input
        if (state.errorState && action !== 'clear') {
            clearAll();
        }

        switch (action) {
            case 'number':
                inputNumber(value);
                break;
            case 'decimal':
                inputDecimal();
                break;
            case 'operator':
                inputOperator(value);
                break;
            case 'equals':
                calculate();
                break;
            case 'clear':
                clearAll();
                break;
            case 'delete':
                deleteLastDigit();
                break;
            case 'percent':
                inputPercent();
                break;
            case 'toggle-sign':
                toggleSign();
                break;
        }

        updateDisplay();
        updateOperatorHighlight();
    }

    // ============================================
    // NUMBER INPUT
    // ============================================
    function inputNumber(num) {
        if (state.waitingForOperand) {
            state.currentValue = num;
            state.waitingForOperand = false;
        } else {
            // Prevent leading zeros
            if (state.currentValue === '0') {
                state.currentValue = num;
            } else if (state.currentValue.length < MAX_DISPLAY_LENGTH) {
                state.currentValue += num;
            }
        }
    }

    // ============================================
    // DECIMAL INPUT
    // ============================================
    function inputDecimal() {
        if (state.waitingForOperand) {
            state.currentValue = '0.';
            state.waitingForOperand = false;
            return;
        }

        // Prevent multiple decimal points
        if (!state.currentValue.includes('.')) {
            if (state.currentValue.length < MAX_DISPLAY_LENGTH) {
                state.currentValue += '.';
            }
        }
    }

    // ============================================
    // OPERATOR INPUT
    // ============================================
    function inputOperator(op) {
        const currentNum = parseFloat(state.currentValue);

        if (state.previousValue === null) {
            state.previousValue = currentNum;
        } else if (state.operator && !state.waitingForOperand) {
            // Chain calculations
            const result = performCalculation(state.previousValue, currentNum, state.operator);
            if (result === null) return; // Error occurred
            state.previousValue = result;
            state.currentValue = String(result);
        }

        state.operator = op;
        state.waitingForOperand = true;
        state.expression = `${state.previousValue} ${op}`;
    }

    // ============================================
    // CALCULATION
    // ============================================
    function calculate() {
        if (state.operator === null || state.waitingForOperand) {
            return;
        }

        const currentNum = parseFloat(state.currentValue);
        const result = performCalculation(state.previousValue, currentNum, state.operator);

        if (result === null) return; // Error occurred

        // Build the full expression for history
        const fullExpression = `${state.previousValue} ${state.operator} ${currentNum}`;

        // Add to history
        addToHistory(fullExpression, result);

        // Update state
        state.currentValue = String(result);
        state.previousValue = null;
        state.operator = null;
        state.waitingForOperand = true;
        state.expression = fullExpression;
    }

    // ============================================
    // PERFORM CALCULATION
    // ============================================
    function performCalculation(a, b, operator) {
        let result;
        const jsOperator = OPERATORS[operator];

        switch (jsOperator) {
            case '+':
                result = a + b;
                break;
            case '-':
                result = a - b;
                break;
            case '*':
                result = a * b;
                break;
            case '/':
                if (b === 0) {
                    showError('Cannot divide by zero');
                    return null;
                }
                result = a / b;
                break;
            default:
                return null;
        }

        // Handle very large or very small numbers
        if (!isFinite(result)) {
            showError('Result too large');
            return null;
        }

        // Round to avoid floating point errors
        return roundResult(result);
    }

    // ============================================
    // ROUND RESULT (Handle floating point precision)
    // ============================================
    function roundResult(num) {
        // Handle integer results
        if (Number.isInteger(num)) {
            return num;
        }

        // Round to 10 decimal places to avoid floating point issues
        const rounded = Math.round(num * 1e10) / 1e10;

        // Convert to string and trim trailing zeros
        const str = String(rounded);
        if (str.includes('e')) {
            return rounded; // Scientific notation
        }

        return rounded;
    }

    // ============================================
    // PERCENTAGE
    // ============================================
    function inputPercent() {
        const currentNum = parseFloat(state.currentValue);

        if (state.operator && state.previousValue !== null) {
            // Calculate percentage of previous value
            state.currentValue = String(state.previousValue * (currentNum / 100));
        } else {
            // Simple percentage
            state.currentValue = String(currentNum / 100);
        }

        state.waitingForOperand = true;
    }

    // ============================================
    // TOGGLE SIGN (+/-)
    // ============================================
    function toggleSign() {
        if (state.currentValue !== '0') {
            if (state.currentValue.startsWith('-')) {
                state.currentValue = state.currentValue.substring(1);
            } else {
                state.currentValue = '-' + state.currentValue;
            }
        }
    }

    // ============================================
    // DELETE LAST DIGIT
    // ============================================
    function deleteLastDigit() {
        if (state.waitingForOperand) return;

        if (state.currentValue.length === 1 || 
            (state.currentValue.length === 2 && state.currentValue.startsWith('-'))) {
            state.currentValue = '0';
        } else {
            state.currentValue = state.currentValue.slice(0, -1);
        }
    }

    // ============================================
    // CLEAR ALL
    // ============================================
    function clearAll() {
        state.currentValue = '0';
        state.previousValue = null;
        state.operator = null;
        state.waitingForOperand = false;
        state.expression = '';
        state.errorState = false;
    }

    // ============================================
    // ERROR HANDLING
    // ============================================
    function showError(message) {
        state.errorState = true;
        state.currentValue = message;
        state.previousValue = null;
        state.operator = null;
        state.waitingForOperand = false;
        state.expression = '';
    }

    // ============================================
    // DISPLAY UPDATE
    // ============================================
    function updateDisplay() {
        // Update the main display
        displayScreen.textContent = formatDisplay(state.currentValue);

        // Update the history expression
        historyExpression.textContent = state.expression;

        // Auto-resize text for long numbers
        const length = state.currentValue.length;
        displayScreen.classList.remove('small-text', 'smaller-text', 'error');

        if (state.errorState) {
            displayScreen.classList.add('error');
        } else if (length > 12) {
            displayScreen.classList.add('smaller-text');
        } else if (length > 9) {
            displayScreen.classList.add('small-text');
        }
    }

    // ============================================
    // FORMAT DISPLAY NUMBER
    // ============================================
    function formatDisplay(value) {
        if (state.errorState) return value;

        // Handle very large numbers with scientific notation
        const num = parseFloat(value);
        if (Math.abs(num) >= 1e15 || (Math.abs(num) < 1e-10 && num !== 0)) {
            return num.toExponential(6);
        }

        return value;
    }

    // ============================================
    // OPERATOR HIGHLIGHT
    // ============================================
    function updateOperatorHighlight() {
        buttons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.action === 'operator' && btn.dataset.value === state.operator && state.waitingForOperand) {
                btn.classList.add('active');
            }
        });
    }

    // ============================================
    // HISTORY MANAGEMENT
    // ============================================
    function addToHistory(expression, result) {
        const historyItem = {
            expression: expression,
            result: result,
            timestamp: new Date().toISOString()
        };

        // Add to beginning of array
        state.history.unshift(historyItem);

        // Keep only max items
        if (state.history.length > state.maxHistoryItems) {
            state.history = state.history.slice(0, state.maxHistoryItems);
        }

        saveHistory();
        renderHistory();
    }

    function renderHistory() {
        if (state.history.length === 0) {
            historyList.innerHTML = '<div class="history-empty">No calculations yet</div>';
            return;
        }

        historyList.innerHTML = state.history.map((item, index) => `
            <div class="history-item" data-index="${index}" role="listitem">
                <div class="history-item-expression">${item.expression} =</div>
                <div class="history-item-result">${item.result}</div>
            </div>
        `).join('');

        // Add click handlers to history items
        document.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => {
                const index = parseInt(item.dataset.index);
                loadHistoryItem(index);
            });
        });
    }

    function loadHistoryItem(index) {
        const item = state.history[index];
        if (item) {
            state.currentValue = String(item.result);
            state.waitingForOperand = true;
            updateDisplay();
        }
    }

    function clearAllHistory() {
        state.history = [];
        saveHistory();
        renderHistory();
    }

    function saveHistory() {
        try {
            localStorage.setItem('calculatorHistory', JSON.stringify(state.history));
        } catch (e) {
            console.warn('Could not save history to localStorage');
        }
    }

    function loadHistory() {
        try {
            const saved = localStorage.getItem('calculatorHistory');
            if (saved) {
                state.history = JSON.parse(saved);
                renderHistory();
            }
        } catch (e) {
            console.warn('Could not load history from localStorage');
        }
    }

    // ============================================
    // THEME MANAGEMENT
    // ============================================
    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('calculatorTheme', newTheme);
    }

    function loadTheme() {
        const savedTheme = localStorage.getItem('calculatorTheme');
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

        if (savedTheme) {
            document.documentElement.setAttribute('data-theme', savedTheme);
        } else if (prefersDark) {
            document.documentElement.setAttribute('data-theme', 'dark');
        }
    }

    // ============================================
    // START THE CALCULATOR
    // ============================================
    init();

})();