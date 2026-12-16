// Browser acceptance for Select and DatePicker (local generated pages).
async function verifyPickerContracts(page, generated = false, inspectPanel = async () => {}) {
  const blockers = [], warnings = [];
  const inspected = { select: 0, datepicker: 0 };
  const triggers = page.locator('button.gj-m-select[aria-haspopup="dialog"]');
  const url = page.url();
  for (let index = 0, count = await triggers.count(); index < count; index++) {
    const trigger = triggers.nth(index);
    if (!await trigger.isVisible() || await trigger.isDisabled() || await trigger.getAttribute('aria-disabled') === 'true') continue;
    const date = await trigger.evaluate(node => node.classList.contains('gj-m-datepicker'));
    const id = await trigger.getAttribute('aria-controls');
    const name = (date ? 'DatePicker' : 'Select') + '「' + ((await trigger.textContent()).trim() || index + 1) + '」';
    if (!id) {
      (generated ? blockers : warnings).push(name + '缺少 aria-controls，无法定位对应的弹层');
      continue;
    }
    const panel = page.locator('[id=' + JSON.stringify(id) + ']');
    if (await panel.count() > 1) {
      blockers.push(name + '的 aria-controls 指向重复 ID');
      continue;
    }
    const value = trigger.locator('.gj-m-select-value');
    const before = await value.textContent({ timeout: 1500 }).catch(() => null);
    try {
      await trigger.click({ timeout: 1500 });
      await panel.waitFor({ state: 'visible', timeout: 1500 });
      await panel.evaluate(async node => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await Promise.race([Promise.allSettled(node.getAnimations().map(animation => animation.finished)),
          new Promise(resolve => setTimeout(resolve, 400))]);
      });
      inspected[date ? 'datepicker' : 'select']++;
      await inspectPanel(id);
      const gap = await panel.evaluate(node => innerHeight - node.getBoundingClientRect().bottom);
      if (Math.abs(gap) > 1) blockers.push(name + '弹层须贴底，实测底边距 ' + Math.round(gap) + 'px');
      if (!date) {
        const spacing = await panel.evaluate(node => {
          const panelBox = node.getBoundingClientRect();
          const rows = [...node.querySelectorAll('.gj-m-selection > .gj-m-selection-item > .gj-m-selection-item-content')]
            .map(content => content.getBoundingClientRect()).filter(rect => rect.width > 0 && rect.height > 0);
          if (!rows.length) return null;
          const probe = document.createElement('span');
          probe.hidden = true;
          probe.style.paddingLeft = 'var(--space-16)';
          node.append(probe);
          const expected = parseFloat(getComputedStyle(probe).paddingLeft);
          probe.remove();
          const offset = rows.map(rect => [rect.left - panelBox.left, panelBox.right - rect.right])
            .find(pair => pair.some(value => Math.abs(value - expected) > 1));
          return expected > 0 && offset ? { expected, offset } : null;
        });
        if (spacing) {
          blockers.push(name + '选项内容距弹层两侧须各为 ' + spacing.expected.toFixed(1) +
            'px，实测 ' + spacing.offset.map(value => value.toFixed(1)).join(' / ') + 'px');
        }
        continue;
      }
      const day = panel.locator('.gj-m-calendar-day:enabled:not(.is-selected):not([aria-disabled="true"])').first();
      if (before === null || !await day.count()) {
        warnings.push(name + '缺可选日期或读不到回填字段，确认前不回填需人工实测');
        continue;
      }
      await day.click({ timeout: 1500 });
      if (!await panel.isVisible() || (await value.textContent({ timeout: 1500 })).trim() !== before.trim()) {
        blockers.push(name + '点选日期必须保留弹层且在确认前保持原值');
      } else if (!await panel.getByRole('button', { name: '确认', exact: true }).isEnabled({ timeout: 1500 }).catch(() => false)) {
        blockers.push(name + '选定日期后缺少可用的确认按钮');
      }
    } catch {
      blockers.push(name + '未能打开或操作关联弹层 #' + id);
    } finally {
      // Never click confirmation on an arbitrary page. Reset the temporary selection.
      await page.goto(url, { waitUntil: 'domcontentloaded' });
    }
  }
  return { blockers, warnings, inspected };
}

module.exports = { verifyPickerContracts };
