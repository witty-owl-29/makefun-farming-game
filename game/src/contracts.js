// Delivery contracts for Sunmeadow Terraces: three orders on the
// board at a time, each with a deadline and an early-delivery
// bonus. Delivering pays the reward and draws a fresh contract;
// missing a deadline replaces the order overnight.

import { CONTRACT_TEMPLATES, makeContractFromTemplate } from './data-world.js';

export function heldCount(state, itemId) {
  return (state.harvest[itemId] || 0) + (state.goods[itemId] || 0) + (state.milled[itemId] || 0);
}

export function contractProgress(state, contract) {
  return { item: contract.item, need: contract.need, have: heldCount(state, contract.item), daysLeft: contract.deadlineDay - state.day };
}

export function completeContract(state, index) {
  const contract = state.contracts[index];
  if (!contract) return { ok: false, reason: 'No such contract' };
  if (state.day > contract.deadlineDay) return { ok: false, reason: 'Contract expired' };
  if (heldCount(state, contract.item) < contract.need) return { ok: false, reason: 'Not enough goods yet' };
  let left = contract.need;
  const fromHarvest = Math.min(state.harvest[contract.item] || 0, left);
  state.harvest[contract.item] -= fromHarvest;
  left -= fromHarvest;
  const fromGoods = Math.min(state.goods[contract.item] || 0, left);
  state.goods[contract.item] -= fromGoods;
  left -= fromGoods;
  if (left > 0) state.milled[contract.item] -= left;
  const early = state.day < contract.deadlineDay;
  const paid = contract.reward + (early ? contract.bonus : 0);
  state.coins += paid;
  state.stats.earned += paid;
  state.contracts.splice(index, 1);
  refreshContracts(state);
  return { ok: true, paid, early };
}

export function refreshContracts(state) {
  state.contracts = state.contracts.filter((c) => state.day <= c.deadlineDay);
  let guard = 0;
  while (state.contracts.length < 3 && guard < 36) {
    const tpl = CONTRACT_TEMPLATES[(state.day * 3 + guard) % CONTRACT_TEMPLATES.length];
    guard += 1;
    if (state.contracts.some((c) => c.templateId === tpl.id)) continue;
    state.contracts.push(makeContractFromTemplate(tpl, state.day));
  }
  return state.contracts;
}
