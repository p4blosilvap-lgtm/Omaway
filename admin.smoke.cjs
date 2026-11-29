const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const nodes = new Map();
function get(key) {
    if (!nodes.has(key)) nodes.set(key, {
        innerHTML: '', textContent: '', value: '', hidden: true, open: false, handlers: {},
        addEventListener(type, handler) { this.handlers[type] = handler; },
        showModal() { this.open = true; }, close() { this.open = false; }
    });
    return nodes.get(key);
}
let checked = [];
const document = {
    querySelector: get,
    querySelectorAll(selector) { return selector.includes(':checked') ? checked : []; },
    addEventListener(type, handler) { this[type] = handler; }
};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, 'admin.js'), 'utf8'), { document, Intl, setTimeout, clearTimeout });
function click(selector, dataset) { document.click({ target: { closest: value => value === selector ? { dataset } : null } }); }
assert.ok(get('#content').innerHTML.includes('Faturas recentes'));
click('[data-section]', { section: 'invoices' });
assert.ok(get('#results').innerHTML.includes('Sofia Martins'));
get('#search').value = 'zzzz';
get('#search').handlers.input();
assert.ok(get('#results').innerHTML.includes('Nenhuma fatura'));
get('#search').value = '';
get('#status').value = 'paid';
get('#status').handlers.input();
assert.ok(get('#results').innerHTML.includes('Miguel Costa'));
assert.ok(!get('#results').innerHTML.includes('Sofia Martins'));
click('[data-preview]', { preview: 'demo1' });
assert.equal(get('#dialog').open, true);
assert.ok(get('#dialog-body').innerHTML.includes('Ana Martins'));
assert.ok(get('#dialog-body').innerHTML.includes('Pedro Martins'));
assert.ok(get('#dialog-body').innerHTML.includes('disabled'));
get('#new').handlers.click();
get('#family').value = 'f1';
get('#draft-period').value = '2026-12';
get('#due').value = '2026-12-10';
const submit = () => get('#draft').handlers.submit({ preventDefault() {} });
submit();
assert.ok(get('#notice').textContent.includes('pelo menos um aluno'));
checked = [{ value: 'a1' }, { value: 'a2' }];
submit();
assert.ok(get('#dialog-body').innerHTML.includes('Rascunho 1'));
get('#new').handlers.click();
submit();
assert.ok(get('#notice').textContent.includes('Já existe um documento'));
console.log('PASS: summary, navigation, search, status filter, family preview, required students, draft creation and duplicate prevention.');
