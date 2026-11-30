// Safari natif sur le Mac du workflow, avec un profil WebDriver éphémère.
const {Builder, By} = require('selenium-webdriver');
const assert = require('node:assert/strict');
(async () => {
  const driver = await new Builder().forBrowser('safari').build();
  try {
    await driver.get('http://127.0.0.1:8090/ateliers/');
    await driver.wait(() => driver.findElements(By.css('.choix a[href$="atelier=concepteur"], .choix a[href$="atelier=character-studio"]')).then(links => links.length === 2), 15000);
    assert.equal(await driver.executeScript('return document.querySelectorAll("iframe").length'), 0);
    await driver.findElement(By.css('.choix button')).click();
    await driver.findElement(By.css('[data-graphics=preset] option[value=Faible]')).click();
    await driver.get('http://127.0.0.1:8090/');
    await driver.wait(async () => {
      const game = await driver.findElements(By.id('jeu'));
      if (!game.length) return false;
      await driver.switchTo().frame(game[0]);
      return true;
    }, 25000);
    await driver.wait(async () => {
      const ui = await driver.findElements(By.id('aldoria-interface'));
      if (!ui.length) return false;
      await driver.switchTo().frame(ui[0]);
      return true;
    }, 90000);
    await driver.wait(() => driver.findElements(By.css('#hNew')).then(a => a.length > 0), 25000);
    assert.equal((await driver.findElements(By.css('.choix button'))).length, 3);
    assert.equal((await driver.findElements(By.id('hTest'))).length, 0);
    await driver.findElement(By.css('.choix button:last-child')).click();
    assert.equal(await driver.findElement(By.css('[data-graphics=preset]')).getAttribute('value'), 'Faible');
    await driver.findElement(By.css('.preferences .retour')).click();
    await driver.findElement(By.id('hNew')).click();
    await driver.findElement(By.css('[data-m=new-facile]')).click();
    await driver.wait(() => driver.findElements(By.css('[data-m=tuto-skip]')).then(a => a.length > 0), 20000);
    console.log('SAFARI_ACCUEILS_OK');
  } finally { await driver.quit(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
