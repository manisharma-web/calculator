// ==========================================
// 1. TAB NAVIGATION
// ==========================================
function switchView(viewId, tabEl) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
    tabEl.classList.add('active');
}

// ==========================================
// 2. STABLE CALCULATOR ENGINE
// ==========================================
let currentInput = '0';
let previousInput = '';
let selectedOperator = null;
let shouldResetScreen = false;

const currOpDisplay = document.getElementById('currOp');
const prevOpDisplay = document.getElementById('prevOp');

function updateScreen() {
    currOpDisplay.textContent = currentInput;
    if (selectedOperator != null) {
        const symbolMap = { '/': '÷', '*': '×', '-': '−', '+': '+', '%': '%' };
        prevOpDisplay.textContent = `${previousInput} ${symbolMap[selectedOperator] || selectedOperator}`;
    } else {
        prevOpDisplay.textContent = '';
    }
}

function appendNumber(num) {
    if (currentInput === 'Error') currentInput = '0';
    if (shouldResetScreen) {
        currentInput = '';
        shouldResetScreen = false;
    }
    if (num === '.' && currentInput.includes('.')) return;
    if (currentInput === '0' && num !== '.') {
        currentInput = (num === '00') ? '0' : num;
    } else {
        currentInput += num;
    }
    updateScreen();
}

function appendOperator(op) {
    if (currentInput === 'Error') return;
    if (selectedOperator !== null && !shouldResetScreen) {
        compute(false);
    }
    previousInput = currentInput;
    selectedOperator = op;
    shouldResetScreen = true;
    updateScreen();
}

function clearAll() {
    currentInput = '0';
    previousInput = '';
    selectedOperator = null;
    shouldResetScreen = false;
    updateScreen();
}

function backspace() {
    if (shouldResetScreen || currentInput === 'Error') {
        clearAll();
        return;
    }
    currentInput = currentInput.toString().slice(0, -1);
    if (currentInput === '' || currentInput === '-') currentInput = '0';
    updateScreen();
}

function compute(speakResult = false) {
    if (selectedOperator === null || shouldResetScreen) return;
    const prev = parseFloat(previousInput);
    const current = parseFloat(currentInput);
    if (isNaN(prev) || isNaN(current)) return;

    let result;
    switch (selectedOperator) {
        case '+': result = prev + current; break;
        case '-': result = prev - current; break;
        case '*': result = prev * current; break;
        case '/':
            if (current === 0) {
                currentInput = 'Error';
                selectedOperator = null;
                updateScreen();
                if (speakResult) speakText("Cannot divide by zero");
                return;
            }
            result = prev / current;
            break;
        case '%': result = (prev * current) / 100; break;
        default: return;
    }

    result = Math.round(result * 100000000) / 100000000;
    currentInput = result.toString();
    selectedOperator = null;
    previousInput = '';
    shouldResetScreen = true;
    updateScreen();

    if (speakResult) {
        speakText(`The answer is ${result}`);
    }
}

// Keyboard Support
document.addEventListener('keydown', (e) => {
    if (!document.getElementById('calcView').classList.contains('active')) return;
    if (e.key >= '0' && e.key <= '9') appendNumber(e.key);
    if (e.key === '.') appendNumber('.');
    if (['+', '-', '*', '/', '%'].includes(e.key)) appendOperator(e.key);
    if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); compute(false); }
    if (e.key === 'Backspace') backspace();
    if (e.key === 'Escape') clearAll();
});

// ==========================================
// 3. USD TO INR CONVERTER LOGIC
// ==========================================
let usdToInrMode = true;

function toggleDirection() {
    usdToInrMode = !usdToInrMode;
    document.getElementById('inputLabel').textContent = usdToInrMode
        ? 'Enter US Dollars ($ USD)'
        : 'Enter Indian Rupees (₹ INR)';
    document.getElementById('outLabel').textContent = usdToInrMode
        ? 'Rupees (INR)'
        : 'US Dollars (USD)';
    document.getElementById('dirText').textContent = usdToInrMode
        ? 'USD → INR'
        : 'INR → USD';
    runConversion();
}

function runConversion() {
    const amt = parseFloat(document.getElementById('amountInput').value) || 0;
    const rate = parseFloat(document.getElementById('rateInput').value) || 1;
    const outEl = document.getElementById('finalConverted');

    if (usdToInrMode) {
        const totalInr = amt * rate;
        outEl.textContent = '₹ ' + totalInr.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return totalInr.toFixed(2);
    } else {
        const totalUsd = amt / rate;
        outEl.textContent = '$ ' + totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return totalUsd.toFixed(2);
    }
}

// ==========================================
// 4. ALEXA-STYLE VOICE RECOGNITION & SPEECH
// ==========================================
function speakText(text) {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.rate = 1;
        window.speechSynthesis.speak(utterance);
    }
}

function startVoiceAssistant() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const statusEl = document.getElementById('voiceStatus');
    const voiceBtn = document.getElementById('voiceBtn');

    if (!SpeechRecognition) {
        statusEl.textContent = "Voice recognition is not supported in this browser. Use Chrome or Edge.";
        return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => {
        voiceBtn.classList.add('listening');
        voiceBtn.textContent = '🛑 Listening...';
        statusEl.textContent = 'Listening... Speak now (e.g., "50 dollar to rupees" or "120 plus 80")';
    };

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        statusEl.textContent = `You said: "${transcript}"`;
        processVoiceCommand(transcript);
    };

    recognition.onerror = () => {
        statusEl.textContent = "Could not hear clearly. Please tap 'Ask Voice' and try again.";
    };

    recognition.onend = () => {
        voiceBtn.classList.remove('listening');
        voiceBtn.textContent = '🎤 Ask Voice';
    };

    recognition.start();
}

function processVoiceCommand(cmd) {
    // Check if user asked for Dollar to Rupee conversion
    if (cmd.includes('dollar') || cmd.includes('usd') || cmd.includes('rupee')) {
        const numbers = cmd.match(/[\d.]+/);
        const value = numbers ? parseFloat(numbers[0]) : 1;

        switchView('usdView', document.getElementById('tabUsd'));
        if (cmd.includes('rupee to dollar') || cmd.includes('inr to usd')) {
            if (usdToInrMode) toggleDirection();
            document.getElementById('amountInput').value = value;
            const converted = runConversion();
            speakText(`${value} Indian Rupees is ${converted} US Dollars`);
        } else {
            if (!usdToInrMode) toggleDirection();
            document.getElementById('amountInput').value = value;
            const converted = runConversion();
            speakText(`${value} US Dollars is ${converted} Indian Rupees`);
        }
        return;
    }

    // Standard Voice Math Parsing
    switchView('calcView', document.getElementById('tabCalc'));
    let mathExpr = cmd
        .replace(/plus|add/g, '+')
        .replace(/minus|subtract/g, '-')
        .replace(/into|multiply by|multiplied by|times|x/g, '*')
        .replace(/divide by|divided by/g, '/')
        .replace(/[^0-9+\-*/.%]/g, '');

    const match = mathExpr.match(/^([\d.]+)([+\-*/%])([\d.]+)$/);
    if (match) {
        previousInput = match[1];
        selectedOperator = match[2];
        currentInput = match[3];
        shouldResetScreen = false;
        compute(true);
    } else {
        document.getElementById('voiceStatus').textContent = `Heard "${cmd}" — Try saying "25 times 4" or "10 dollars to rupees"`;
        speakText("Sorry, please say two numbers with plus, minus, multiply, or divide.");
    }
}

// Initialize default USD conversion on load
runConversion();
