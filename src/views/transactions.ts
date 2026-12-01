import { EXPENSE_CATEGORIES, INCOME_SOURCES } from '../constants';
import { store } from '../state/store';
import type { Transaction, TransactionKind } from '../types';
import { transactionsToCsv } from '../utils/csv';
import { formatDay, isISODate, monthLong, today } from '../utils/date';
import { qs } from '../utils/dom';
import { escapeHtml, formatMoneyExact } from '../utils/format';
import { createId } from '../utils/id';
import { roundCents } from '../utils/math';
import type { View } from './view';

let editingId: string | null = null;

const form = () => qs<HTMLFormElement>('#tx-form');
const amountInput = () => qs<HTMLInputElement>('#tx-amount');
const categorySelect = () => qs<HTMLSelectElement>('#tx-category');
const dateInput = () => qs<HTMLInputElement>('#tx-date');
const noteInput = () => qs<HTMLInputElement>('#tx-note');
const errorText = () => qs('#tx-error');

function selectedKind(): TransactionKind {
  const radios = form().elements.namedItem('kind') as RadioNodeList;
  return radios.value === 'income' ? 'income' : 'expense';
}

function setKind(kind: TransactionKind): void {
  qs<HTMLInputElement>(`#tx-form input[name="kind"][value="${kind}"]`).checked = true;
  const options = kind === 'income' ? INCOME_SOURCES : EXPENSE_CATEGORIES;
  categorySelect().innerHTML = options.map((o) => `<option>${o}</option>`).join('');
  qs('#tx-category-label').textContent = kind === 'income' ? 'Source' : 'Category';
}

function resetForm(): void {
  editingId = null;
  qs('#tx-form-title').textContent = 'Add a transaction';
  qs('#tx-submit').textContent = 'Add transaction';
  qs('#tx-cancel').hidden = true;
  amountInput().value = '';
  noteInput().value = '';
  errorText().textContent = '';
}

function startEdit(id: string): void {
  const tx = store.current.transactions.find((t) => t.id === id);
  if (!tx) return;

  editingId = id;
  setKind(tx.kind);
  const select = categorySelect();
  // Keep categories that are no longer in the preset list editable.
  if (![...select.options].some((o) => o.value === tx.category)) {
    select.insertAdjacentHTML('beforeend', `<option>${escapeHtml(tx.category)}</option>`);
  }
  select.value = tx.category;
  amountInput().value = String(tx.amount);
  dateInput().value = tx.date;
  noteInput().value = tx.note;

  qs('#tx-form-title').textContent = 'Edit transaction';
  qs('#tx-submit').textContent = 'Save changes';
  qs('#tx-cancel').hidden = false;
  form().scrollIntoView({ block: 'nearest' });
  amountInput().focus();
}

function handleSubmit(event: SubmitEvent): void {
  event.preventDefault();
  const amount = Number.parseFloat(amountInput().value);
  const date = dateInput().value;

  if (!(amount > 0)) {
    errorText().textContent = 'Enter an amount above zero.';
    amountInput().focus();
    return;
  }
  if (!isISODate(date)) {
    errorText().textContent = 'Pick a date.';
    dateInput().focus();
    return;
  }

  const wasEditing = editingId;
  const tx: Transaction = {
    id: wasEditing ?? createId('t'),
    date,
    kind: selectedKind(),
    category: categorySelect().value,
    amount: roundCents(amount),
    note: noteInput().value.trim(),
  };

  store.commit(
    (state) => {
      const index = state.transactions.findIndex((t) => t.id === wasEditing);
      if (wasEditing && index >= 0) state.transactions[index] = tx;
      else state.transactions.push(tx);
    },
    {
      message: wasEditing
        ? 'Changes saved'
        : `Added ${formatMoneyExact(tx.amount)} ${tx.kind === 'income' ? 'from' : 'to'} ${tx.category}`,
    },
  );
  store.setMonth(date.slice(0, 7));
  resetForm();
  amountInput().focus();
}

function deleteTransaction(id: string): void {
  const tx = store.current.transactions.find((t) => t.id === id);
  if (!tx) return;
  if (editingId === id) resetForm();
  store.commit(
    (state) => {
      state.transactions = state.transactions.filter((t) => t.id !== id);
    },
    { message: `Deleted ${formatMoneyExact(tx.amount)} ${tx.category} entry` },
  );
}

async function copyCsv(): Promise<void> {
  const { transactions } = store.current;
  try {
    await navigator.clipboard.writeText(transactionsToCsv(transactions));
    store.notify({ message: `Copied ${transactions.length} rows as CSV`, canUndo: false });
  } catch {
    store.notify({ message: 'Your browser blocked copying here', canUndo: false });
  }
}

/** Jump to the form, ready to log income. Used by the Income view. */
export function startIncomeEntry(): void {
  resetForm();
  setKind('income');
  location.hash = '#transactions';
  requestAnimationFrame(() => amountInput().focus());
}

function renderList(): void {
  const { transactions } = store.current;
  const month = store.selectedMonth;
  const query = qs<HTMLInputElement>('#tx-search').value.trim().toLowerCase();
  const showAll = qs<HTMLSelectElement>('#tx-range').value === 'all';
  const thisYear = today().slice(0, 4);

  const rows = transactions
    .filter((t) => showAll || t.date.startsWith(month))
    .filter((t) => !query || `${t.note} ${t.category}`.toLowerCase().includes(query))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  qs('#tx-table tbody').innerHTML = rows
    .map((t) => {
      const isIncome = t.kind === 'income';
      const id = escapeHtml(t.id);
      const year = showAll && t.date.slice(0, 4) !== thisYear ? ` ${t.date.slice(0, 4)}` : '';
      return `<tr>
        <td data-label="Date">${formatDay(t.date)}${year}</td>
        <td data-label="Note">${escapeHtml(t.note || '—')}</td>
        <td data-label="${isIncome ? 'Source' : 'Category'}">${escapeHtml(t.category)}</td>
        <td data-label="Amount" class="num${isIncome ? ' is-income' : ''}">${isIncome ? '+' : '−'}${formatMoneyExact(t.amount)}</td>
        <td class="table__actions">
          <button class="icon-btn" type="button" data-edit="${id}">Edit</button>
          <button class="icon-btn" type="button" data-delete="${id}">Delete</button>
        </td>
      </tr>`;
    })
    .join('');

  qs('#tx-empty').hidden = rows.length > 0;
}

export const transactionsView: View = {
  mount() {
    setKind('expense');
    dateInput().value = today();

    form().addEventListener('submit', handleSubmit);
    form().addEventListener('change', (event) => {
      const target = event.target as HTMLInputElement;
      if (target.name === 'kind') setKind(target.value === 'income' ? 'income' : 'expense');
    });
    qs('#tx-cancel').addEventListener('click', resetForm);

    qs('#tx-table').addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      const edit = target.closest<HTMLElement>('[data-edit]');
      const remove = target.closest<HTMLElement>('[data-delete]');
      if (edit?.dataset.edit) startEdit(edit.dataset.edit);
      if (remove?.dataset.delete) deleteTransaction(remove.dataset.delete);
    });

    qs('#tx-search').addEventListener('input', renderList);
    qs('#tx-range').addEventListener('change', renderList);
    qs('#tx-copy-csv').addEventListener('click', () => void copyCsv());
  },

  render(_state, month) {
    qs('#tx-range option[value="month"]').textContent = monthLong(month);
    renderList();
  },
};
