// Token types
const TokenType = {
    NUMBER: 'NUMBER',
    STRING: 'STRING',
    IDENTIFIER: 'IDENTIFIER',
    KEYWORD: 'KEYWORD',
    OPERATOR: 'OPERATOR',
    PUNCTUATION: 'PUNCTUATION',
    COMMENT: 'COMMENT',
    EOF: 'EOF'
};

// Keywords in our language
const KEYWORDS = new Set(['let', 'show', 'if', 'ifnot', 'otherwise', 'loop', 'repeat', 'true', 'false']);

// Operators in our language
const OPERATORS = new Set(['+', '-', '*', '/', '=', '>', '<', '>=', '<=', '==', '!=', '&&', '||']);

// Punctuation
const PUNCTUATION = new Set(['{', '}', '(', ')', ';']);

// Lexer - converts source code into tokens
class Lexer {
    constructor(source) {
        this.source = source;
        this.position = 0;
        this.currentChar = this.source[0];
    }

    advance() {
        this.position++;
        this.currentChar = this.position < this.source.length ? 
            this.source[this.position] : null;
    }

    peek() {
        const peekPos = this.position + 1;
        return peekPos < this.source.length ? this.source[peekPos] : null;
    }

    skipWhitespace() {
        while (this.currentChar !== null && /\s/.test(this.currentChar)) {
            this.advance();
        }
    }

    skipComment() {
        while (this.currentChar !== null && this.currentChar !== '\n') {
            this.advance();
        }
        if (this.currentChar === '\n') {
            this.advance();
        }
    }

    getNumber() {
        let result = '';
        while (this.currentChar !== null && /\d/.test(this.currentChar)) {
            result += this.currentChar;
            this.advance();
        }
        return {
            type: TokenType.NUMBER,
            value: parseInt(result, 10)
        };
    }

    getString() {
        let result = '';
        this.advance(); // skip opening quote
        while (this.currentChar !== null && this.currentChar !== '"') {
            result += this.currentChar;
            this.advance();
        }
        this.advance(); // skip closing quote
        return {
            type: TokenType.STRING,
            value: result
        };
    }

    getIdentifierOrKeyword() {
        let result = '';
        while (this.currentChar !== null && /[a-zA-Z0-9_]/.test(this.currentChar)) {
            result += this.currentChar;
            this.advance();
        }

        if (KEYWORDS.has(result)) {
            return {
                type: TokenType.KEYWORD,
                value: result
            };
        }

        return {
            type: TokenType.IDENTIFIER,
            value: result
        };
    }

    getOperator() {
        // Handle multi-character operators (like >=, <=, ==, !=)
        let op = this.currentChar;
        this.advance();
        
        if (op === '=' && this.currentChar === '=') {
            this.advance();
            return { type: TokenType.OPERATOR, value: '==' };
        } else if (op === '!' && this.currentChar === '=') {
            this.advance();
            return { type: TokenType.OPERATOR, value: '!=' };
        } else if ((op === '>' || op === '<') && this.currentChar === '=') {
            this.advance();
            return { type: TokenType.OPERATOR, value: op + '=' };
        } else if ((op === '&' && this.currentChar === '&') || (op === '|' && this.currentChar === '|')) {
            const combined = op + this.currentChar;
            this.advance();
            return { type: TokenType.OPERATOR, value: combined };
        }
        
        return { type: TokenType.OPERATOR, value: op };
    }

    getNextToken() {
        while (this.currentChar !== null) {
            if (/\s/.test(this.currentChar)) {
                this.skipWhitespace();
                continue;
            }

            if (this.currentChar === '/' && this.peek() === '/') {
                this.skipComment();
                continue;
            }

            if (/\d/.test(this.currentChar)) {
                return this.getNumber();
            }

            if (this.currentChar === '"') {
                return this.getString();
            }

            if (/[a-zA-Z_]/.test(this.currentChar)) {
                return this.getIdentifierOrKeyword();
            }

            if (OPERATORS.has(this.currentChar)) {
                return this.getOperator();
            }

            if (PUNCTUATION.has(this.currentChar)) {
                const punct = this.currentChar;
                this.advance();
                return {
                    type: TokenType.PUNCTUATION,
                    value: punct
                };
            }

            throw new Error(`Unexpected character: ${this.currentChar}`);
        }

        return { type: TokenType.EOF, value: null };
    }

    getAllTokens() {
        const tokens = [];
        let token = this.getNextToken();
        while (token.type !== TokenType.EOF) {
            tokens.push(token);
            token = this.getNextToken();
        }
        return tokens;
    }
}

// Parser - converts tokens into an Abstract Syntax Tree (AST)
class Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.currentTokenIndex = 0;
        this.currentToken = this.tokens[0];
    }

    advance() {
        this.currentTokenIndex++;
        this.currentToken = this.currentTokenIndex < this.tokens.length ? 
            this.tokens[this.currentTokenIndex] : { type: TokenType.EOF, value: null };
    }

    eat(tokenType, value = null) {
        if (this.currentToken.type === tokenType && 
            (value === null || this.currentToken.value === value)) {
            this.advance();
        } else {
            throw new Error(`Expected ${tokenType}${value ? ` with value ${value}` : ''}, got ${this.currentToken.type} with value ${this.currentToken.value}`);
        }
    }

    parse() {
        const statements = [];
        while (this.currentToken.type !== TokenType.EOF) {
            statements.push(this.parseStatement());
        }
        return statements;
    }

    parseStatement() {
        if (this.currentToken.type === TokenType.KEYWORD) {
            switch (this.currentToken.value) {
                case 'let': return this.parseVariableDeclaration();
                case 'show': return this.parseShowStatement();
                case 'if': return this.parseIfStatement();
                case 'loop': return this.parseLoopStatement();
                case 'repeat': return this.parseRepeatStatement();
                default: throw new Error(`Unexpected keyword: ${this.currentToken.value}`);
            }
        } else if (this.currentToken.type === TokenType.IDENTIFIER && 
                  this.peekNextToken().type === TokenType.OPERATOR && 
                  this.peekNextToken().value === '=') {
            return this.parseAssignment();
        } else {
            throw new Error(`Unexpected token: ${this.currentToken.value}`);
        }
    }

    peekNextToken() {
        return this.tokens[this.currentTokenIndex + 1] || { type: TokenType.EOF, value: null };
    }

    parseBlock() {
        this.eat(TokenType.PUNCTUATION, '{');
        const statements = [];
        while (this.currentToken.type !== TokenType.PUNCTUATION || this.currentToken.value !== '}') {
            statements.push(this.parseStatement());
        }
        this.eat(TokenType.PUNCTUATION, '}');
        return statements;
    }

    parseVariableDeclaration() {
        this.eat(TokenType.KEYWORD, 'let');
        const name = this.currentToken.value;
        this.eat(TokenType.IDENTIFIER);
        this.eat(TokenType.OPERATOR, '=');
        const value = this.parseExpression();
        return {
            type: 'VariableDeclaration',
            name,
            value
        };
    }

    parseAssignment() {
        const name = this.currentToken.value;
        this.eat(TokenType.IDENTIFIER);
        this.eat(TokenType.OPERATOR, '=');
        const value = this.parseExpression();
        return {
            type: 'Assignment',
            name,
            value
        };
    }

    parseShowStatement() {
        this.eat(TokenType.KEYWORD, 'show');
        const value = this.parseExpression();
        return {
            type: 'ShowStatement',
            value
        };
    }

    parseIfStatement() {
        this.eat(TokenType.KEYWORD, 'if');
        const condition = this.parseExpression();
        const consequent = this.parseBlock();
        
        let alternate = null;
        if (this.currentToken.type === TokenType.KEYWORD && this.currentToken.value === 'otherwise') {
            this.eat(TokenType.KEYWORD, 'otherwise');
            alternate = this.parseBlock();
        } else if (this.currentToken.type === TokenType.KEYWORD && this.currentToken.value === 'ifnot') {
            this.eat(TokenType.KEYWORD, 'ifnot');
            alternate = [this.parseIfStatement()];
        }
        
        return {
            type: 'IfStatement',
            condition,
            consequent,
            alternate
        };
    }

    parseLoopStatement() {
        this.eat(TokenType.KEYWORD, 'loop');
        const condition = this.parseExpression();
        const body = this.parseBlock();
        return {
            type: 'LoopStatement',
            condition,
            body
        };
    }

    parseRepeatStatement() {
        this.eat(TokenType.KEYWORD, 'repeat');
        const times = this.parseExpression();
        const body = this.parseBlock();
        return {
            type: 'RepeatStatement',
            times,
            body
        };
    }

    parseExpression() {
        return this.parseLogicalExpression();
    }

    parseLogicalExpression() {
        let node = this.parseComparisonExpression();

        while (this.currentToken.type === TokenType.OPERATOR && 
              (this.currentToken.value === '&&' || this.currentToken.value === '||')) {
            const operator = this.currentToken.value;
            this.eat(TokenType.OPERATOR);
            node = {
                type: 'LogicalExpression',
                left: node,
                operator,
                right: this.parseComparisonExpression()
            };
        }

        return node;
    }

    parseComparisonExpression() {
        let node = this.parseAdditiveExpression();

        while (this.currentToken.type === TokenType.OPERATOR && 
              ['==', '!=', '<', '>', '<=', '>='].includes(this.currentToken.value)) {
            const operator = this.currentToken.value;
            this.eat(TokenType.OPERATOR);
            node = {
                type: 'ComparisonExpression',
                left: node,
                operator,
                right: this.parseAdditiveExpression()
            };
        }

        return node;
    }

    parseAdditiveExpression() {
        let node = this.parseMultiplicativeExpression();

        while (this.currentToken.type === TokenType.OPERATOR && 
              (this.currentToken.value === '+' || this.currentToken.value === '-')) {
            const operator = this.currentToken.value;
            this.eat(TokenType.OPERATOR);
            node = {
                type: 'BinaryExpression',
                left: node,
                operator,
                right: this.parseMultiplicativeExpression()
            };
        }

        return node;
    }

    parseMultiplicativeExpression() {
        let node = this.parsePrimaryExpression();

        while (this.currentToken.type === TokenType.OPERATOR && 
              (this.currentToken.value === '*' || this.currentToken.value === '/')) {
            const operator = this.currentToken.value;
            this.eat(TokenType.OPERATOR);
            node = {
                type: 'BinaryExpression',
                left: node,
                operator,
                right: this.parsePrimaryExpression()
            };
        }

        return node;
    }

    parsePrimaryExpression() {
        const token = this.currentToken;

        if (token.type === TokenType.NUMBER) {
            this.eat(TokenType.NUMBER);
            return {
                type: 'NumberLiteral',
                value: token.value
            };
        } else if (token.type === TokenType.STRING) {
            this.eat(TokenType.STRING);
            return {
                type: 'StringLiteral',
                value: token.value
            };
        } else if (token.type === TokenType.KEYWORD && (token.value === 'true' || token.value === 'false')) {
            this.eat(TokenType.KEYWORD);
            return {
                type: 'BooleanLiteral',
                value: token.value === 'true'
            };
        } else if (token.type === TokenType.IDENTIFIER) {
            this.eat(TokenType.IDENTIFIER);
            return {
                type: 'Identifier',
                name: token.value
            };
        } else if (token.type === TokenType.PUNCTUATION && token.value === '(') {
            this.eat(TokenType.PUNCTUATION, '(');
            const node = this.parseExpression();
            this.eat(TokenType.PUNCTUATION, ')');
            return node;
        } else {
            throw new Error(`Unexpected token: ${token.value}`);
        }
    }
}

// Interpreter - executes the AST
class Interpreter {
    constructor(ast) {
        this.ast = ast;
        this.variables = {};
        this.output = [];
    }

    interpret() {
        try {
            for (const node of this.ast) {
                this.visit(node);
            }
            return this.output.join('\n');
        } catch (error) {
            return `Runtime error: ${error.message}`;
        }
    }

    visit(node) {
        const methodName = `visit${node.type}`;
        if (this[methodName]) {
            return this[methodName](node);
        } else {
            throw new Error(`No visit method for ${node.type}`);
        }
    }

    visitVariableDeclaration(node) {
        this.variables[node.name] = this.visit(node.value);
    }

    visitAssignment(node) {
        if (!this.variables.hasOwnProperty(node.name)) {
            throw new Error(`Undefined variable: ${node.name}`);
        }
        this.variables[node.name] = this.visit(node.value);
    }

    visitShowStatement(node) {
        const value = this.visit(node.value);
        this.output.push(String(value));
    }

    visitIfStatement(node) {
        const condition = this.visit(node.condition);
        if (condition) {
            for (const stmt of node.consequent) {
                this.visit(stmt);
            }
        } else if (node.alternate) {
            for (const stmt of node.alternate) {
                this.visit(stmt);
            }
        }
    }

    visitLoopStatement(node) {
        while (this.visit(node.condition)) {
            for (const stmt of node.body) {
                this.visit(stmt);
            }
        }
    }

    visitRepeatStatement(node) {
        const times = Math.floor(this.visit(node.times));
        for (let i = 0; i < times; i++) {
            for (const stmt of node.body) {
                this.visit(stmt);
            }
        }
    }

    visitLogicalExpression(node) {
        const left = this.visit(node.left);
        if (node.operator === '&&') {
            if (!left) return false;
            return this.visit(node.right);
        } else if (node.operator === '||') {
            if (left) return true;
            return this.visit(node.right);
        }
        throw new Error(`Unknown logical operator: ${node.operator}`);
    }

    visitComparisonExpression(node) {
        const left = this.visit(node.left);
        const right = this.visit(node.right);

        switch (node.operator) {
            case '==': return left == right;
            case '!=': return left != right;
            case '<': return left < right;
            case '>': return left > right;
            case '<=': return left <= right;
            case '>=': return left >= right;
            default: throw new Error(`Unknown comparison operator: ${node.operator}`);
        }
    }

    visitBinaryExpression(node) {
        const left = this.visit(node.left);
        const right = this.visit(node.right);

        switch (node.operator) {
            case '+': 
                // Handle string concatenation
                if (typeof left === 'string' || typeof right === 'string') {
                    return String(left) + String(right);
                }
                return left + right;
            case '-': return left - right;
            case '*': return left * right;
            case '/': return left / right;
            default: throw new Error(`Unknown operator: ${node.operator}`);
        }
    }

    visitNumberLiteral(node) {
        return node.value;
    }

    visitStringLiteral(node) {
        return node.value;
    }

    visitBooleanLiteral(node) {
        return node.value;
    }

    visitIdentifier(node) {
        if (this.variables.hasOwnProperty(node.name)) {
            return this.variables[node.name];
        } else {
            throw new Error(`Undefined variable: ${node.name}`);
        }
    }
}

// Helper function to display tokens with colors
function displayTokens(tokens) {
    const tokensContainer = document.getElementById('tokens');
    tokensContainer.innerHTML = '';
    
    if (tokens.length === 0) {
        tokensContainer.innerHTML = '<pre>No tokens found</pre>';
        return;
    }
    
    const pre = document.createElement('pre');
    tokens.forEach(token => {
        const span = document.createElement('span');
        span.className = `token ${token.type.toLowerCase()}`;
        span.textContent = `${token.type}: ${JSON.stringify(token.value)}`;
        pre.appendChild(span);
        pre.appendChild(document.createElement('br'));
    });
    tokensContainer.appendChild(pre);
}

// Helper function to display AST
function displayAST(ast, container) {
    container.innerHTML = '';
    
    if (!ast || ast.length === 0) {
        container.innerHTML = '<pre>No AST generated</pre>';
        return;
    }
    
    const pre = document.createElement('pre');
    
    function renderNode(node, indent = 0) {
        if (Array.isArray(node)) {
            node.forEach(n => renderNode(n, indent));
            return;
        }
        
        const div = document.createElement('div');
        div.style.marginLeft = `${indent * 20}px`;
        
        if (typeof node === 'object' && node !== null) {
            const typeSpan = document.createElement('span');
            typeSpan.className = 'ast-node-type';
            typeSpan.textContent = node.type;
            div.appendChild(typeSpan);
            
            for (const key in node) {
                if (key !== 'type') {
                    const propDiv = document.createElement('div');
                    propDiv.style.marginLeft = '10px';
                    
                    const keySpan = document.createElement('span');
                    keySpan.className = 'ast-node-property';
                    keySpan.textContent = `${key}: `;
                    propDiv.appendChild(keySpan);
                    
                    if (typeof node[key] === 'object') {
                        div.appendChild(propDiv);
                        renderNode(node[key], indent + 1, div);
                    } else {
                        const valueSpan = document.createElement('span');
                        valueSpan.textContent = JSON.stringify(node[key]);
                        propDiv.appendChild(valueSpan);
                        div.appendChild(propDiv);
                    }
                }
            }
        } else {
            div.textContent = JSON.stringify(node);
        }
        
        pre.appendChild(div);
    }
    
    renderNode(ast);
    container.appendChild(pre);
}

// Tab switching functionality
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab).classList.add('active');
    });
});

// Update line and column info
function updateLineInfo() {
    const textarea = document.getElementById('code-input');
    const text = textarea.value.substr(0, textarea.selectionStart);
    const lines = text.split('\n');
    const line = lines.length;
    const column = lines[lines.length - 1].length + 1;
    document.getElementById('line-info').textContent = `Line ${line}, Column ${column}`;
}

// Run button functionality
document.getElementById('run-button').addEventListener('click', () => {
    const codeInput = document.getElementById('code-input').value;
    const outputContainer = document.getElementById('output');
    const statusMessage = document.getElementById('status-message');
    
    statusMessage.textContent = "Running...";
    outputContainer.innerHTML = '<pre>Running code...</pre>';
    
    try {
        // Lexing
        const lexer = new Lexer(codeInput);
        const tokens = lexer.getAllTokens();
        displayTokens(tokens);
        
        // Parsing
        const parser = new Parser(tokens);
        const ast = parser.parse();
        
        // Display AST
        const astContainer = document.getElementById('ast');
        displayAST(ast, astContainer);
        
        // Interpretation
        const interpreter = new Interpreter(ast);
        const result = interpreter.interpret();
        outputContainer.innerHTML = `<pre>${result}</pre>`;
        statusMessage.textContent = "Execution completed successfully";
    } catch (error) {
        outputContainer.innerHTML = `<pre class="error">Error: ${error.message}</pre>`;
        statusMessage.textContent = "Error occurred during execution";
        console.error(error);
    }
});

// Add event listeners
document.getElementById('code-input').addEventListener('input', updateLineInfo);
document.getElementById('code-input').addEventListener('click', updateLineInfo);
document.getElementById('code-input').addEventListener('keyup', updateLineInfo);

// Initialize
updateLineInfo();