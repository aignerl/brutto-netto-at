<!-- SPDX-License-Identifier: MIT -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { formatMoney, normalizeGross, runCalculation, type ExperimentalResult, type Result } from './adapter';
const year = ref(2026);
const gross = ref('3500');
const state = ref('Wien');
const states = ['Burgenland', 'Kärnten', 'Niederösterreich', 'Oberösterreich', 'Salzburg', 'Steiermark', 'Tirol', 'Vorarlberg', 'Wien'];
const result = ref<Result | null>(null);
const inputError = ref('');
const view = ref<'monthly' | 'first' | 'second' | 'annual'>('monthly');
const success = computed(() => result.value?.status === 'experimental' ? result.value as ExperimentalResult : null);
const activeAmounts = computed(() => {
  const r = success.value;
  if (!r) return null;
  return view.value === 'first' ? r.specialPayments.first : view.value === 'second' ? r.specialPayments.second : r[view.value];
});
const viewLabels = { monthly: 'Laufender Monat', first: '13. Bezug', second: '14. Bezug', annual: 'Gesamtes Jahr' };
const rows = [{ key: 'gross', label: 'Brutto' }, { key: 'socialInsurance', label: 'Sozialversicherung' }, { key: 'incomeTax', label: 'Lohnsteuer' }, { key: 'net', label: 'Netto' }] as const;
watch([year, gross, state], () => { result.value = null; inputError.value = ''; });
function submit() {
  inputError.value = '';
  const amount = normalizeGross(gross.value);
  if (amount === null) {
    result.value = null;
    inputError.value = 'Bitte einen positiven Betrag mit höchstens zwei Nachkommastellen eingeben, z. B. 3500 oder 3500,50. Keine Tausendertrennzeichen.';
    return;
  }
  result.value = runCalculation({ year: year.value, grossMonthly: amount, region: state.value === 'Wien' ? 'vienna' : 'other' });
}
</script>

<template>
  <a class="skip-link" href="#calculator">Zum Rechner</a>
  <header class="site-header shell">
    <a class="wordmark" href="#" aria-label="Brutto Netto AT Start"><span class="brand-symbol" aria-hidden="true">bn</span><span>brutto<span class="wordmark-light">netto</span><small>ÖSTERREICH</small></span></a>
    <nav aria-label="Hauptnavigation"><a href="#scope">Rechenumfang</a><a href="#transparency">Transparenz</a><span class="open-badge">Open Source</span></nav>
  </header>
  <main>
    <section class="hero shell" aria-labelledby="page-title">
      <div class="eyebrow"><span></span> DEIN GEHALT. NACHVOLLZIEHBAR.</div>
      <h1 id="page-title">Vom Brutto zum <span>Netto.</span></h1>
      <p class="hero-copy">Was bleibt von deinem Gehalt? Ein offener Rechner für Österreich. Ohne Konto. Ohne Datenübermittlung.</p>
      <p class="status-pill"><span aria-hidden="true">◌</span> Experimentelle Vorschau · Standardfall 2026</p>
    </section>

    <section id="calculator" class="calculator shell" aria-label="Brutto-Netto-Rechner">
      <form class="input-panel panel" @submit.prevent="submit" novalidate>
        <div class="panel-kicker">01 / DEINE ANGABEN</div>
        <h2>Dein Gehalt im Überblick</h2>
        <p class="subtle">Ganzjährig vollversichert, unter 60, 2.000 bis 12.500 € Monatsbrutto. Keine individuellen Begünstigungen.</p>
        <label for="gross" class="field-label">Monatliches Bruttogehalt</label>
        <div class="money-input"><input id="gross" v-model="gross" inputmode="decimal" type="text" autocomplete="off" spellcheck="false" aria-describedby="gross-help input-error" :aria-invalid="!!inputError"><span aria-hidden="true">EUR</span></div>
        <p id="gross-help" class="field-help">12 Monatsgehälter plus 2 Sonderzahlungen in Höhe je eines Monatsbruttos. Eingabe ohne Tausendertrennzeichen.</p>
        <div class="field-grid">
          <div><label for="year" class="field-label">Berechnungsjahr</label><select id="year" v-model="year"><option :value="2026">2026 · experimentell</option><option :value="2027">2027 · nicht verfügbar</option></select></div>
          <div><label for="state" class="field-label">Bundesland des Beschäftigungsorts</label><select id="state" v-model="state"><option v-for="s in states" :key="s">{{ s }}</option></select></div>
        </div>
        <p class="field-help">Für 2026 unterscheidet der Standardfall Wien und die übrigen Bundesländer.</p>
        <p v-if="year === 2027" class="inline-notice">2027 ist nicht freigegeben. Ohne geprüfte Jahresregeln werden keine Beträge berechnet.</p>
        <details class="advanced"><summary>Weitere Faktoren <span>Derzeit nicht unterstützt</span></summary>
          <p>Diese Vorschau rechnet ausschließlich ohne die folgenden Besonderheiten. Trifft eine davon zu, ist das Ergebnis für deinen Fall nicht geeignet.</p>
          <fieldset disabled><legend>Nicht verfügbare Erweiterungen</legend>
            <label><input type="checkbox"> Kinder und Familienentlastungen</label>
            <label><input type="checkbox"> Pendlerpauschale und Pendlereuro</label>
            <label><input type="checkbox"> Sachbezüge und Freibeträge</label>
            <label><input type="checkbox"> Unterjähriger Eintritt oder Austritt</label>
            <label><input type="checkbox"> Altersabhängige Beitragsbefreiungen</label>
          </fieldset>
          <p class="field-help">Keine Netto-Brutto-Suche, Arbeitgeberkosten oder abweichende Sonderzahlungen.</p>
        </details>
        <p v-if="inputError" id="input-error" role="alert" class="error-message">{{ inputError }}</p>
        <button type="submit" class="calculate-button">{{ year === 2027 ? 'Verfügbarkeit prüfen' : 'Netto berechnen' }} <span aria-hidden="true">→</span></button>
        <p class="privacy-line"><span aria-hidden="true">⌂</span> Die Berechnung bleibt auf deinem Gerät.</p>
      </form>

      <section class="result-panel panel" aria-label="Berechnungsergebnis" aria-live="polite" aria-atomic="true">
        <div class="panel-kicker">02 / DEIN ERGEBNIS</div>
        <template v-if="success && activeAmounts">
          <div class="result-heading"><h2>{{ viewLabels[view] }}</h2><span class="small-badge">{{ success.year }} · experimentell</span></div>
          <p class="net-label">Netto {{ view === 'annual' ? 'im Jahr' : view === 'monthly' ? 'im laufenden Monat' : 'dieser Sonderzahlung' }}</p>
          <p class="net-amount" :class="{ 'amount-long': formatMoney(activeAmounts.net).length > 16 }" data-testid="net-amount">{{ formatMoney(activeAmounts.net) }}</p>
          <div class="result-tabs" role="group" aria-label="Ergebniszeitraum">
            <button v-for="(label, key) in viewLabels" :key="key" type="button" :aria-pressed="view === key" @click="view = key">{{ label }}</button>
          </div>
          <dl class="breakdown"><div v-for="row in rows" :key="row.key" :class="{ total: row.key === 'net' }"><dt>{{ row.label }}</dt><dd>{{ formatMoney(activeAmounts[row.key]) }}</dd></div></dl>
          <p class="field-help">Jahr: zwölf laufende Monatsbezüge und zwei Sonderzahlungen. Keine Hochrechnung eines einzelnen Nettobezugs.</p>
          <div v-if="success.warnings.length" class="result-warnings"><h3>Hinweise des Rechenkerns</h3><ul><li v-for="warning in success.warnings" :key="warning">{{ warning }}</li></ul></div>
          <details class="rules"><summary>Regelwerk &amp; Quellen</summary><p>Version: <code>{{ success.ruleVersion }}</code></p><ul><li v-for="source in success.sources" :key="source.url"><a :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.title }} ↗</a></li></ul><p v-if="!success.sources.length">Der Kern liefert keine Quellenliste. Eine fachliche Freigabe ist damit nicht belegt.</p></details>
        </template>
        <div v-else-if="result && result.status !== 'experimental'" class="empty-state failure" role="status"><span class="empty-symbol" aria-hidden="true">!</span><p class="panel-kicker">KEINE BERECHNUNG</p><h2>{{ result.status === 'unsupported' ? 'Noch nicht verfügbar' : 'Berechnung nicht möglich' }}</h2><p>{{ result.message }}</p><p class="field-help">Es werden keine geschätzten oder ersatzweisen Beträge angezeigt.</p></div>
        <div v-else class="empty-state"><span class="empty-symbol" aria-hidden="true">€</span><h2>Mehr Klarheit für dein Gehalt.</h2><p>Trage dein Bruttogehalt ein und starte die Berechnung. Hier siehst du laufenden Bezug, Sonderzahlungen und Jahressumme.</p><div class="empty-features"><span>12 Monatsbezüge</span><span>13. &amp; 14. Bezug</span><span>Jahressumme</span></div></div>
        <div class="result-footnote">Unverbindliche Orientierung, keine Lohnabrechnung.</div>
      </section>
    </section>

    <section id="scope" class="scope shell">
      <div class="section-intro"><div class="panel-kicker">BEWUSST KLAR BEGRENZT</div><h2>Ein Standardfall.<br>Keine versteckten Annahmen.</h2></div>
      <div class="scope-content"><p>Diese experimentelle Version betrachtet das Jahr 2026 mit zwölf gleich hohen laufenden Bruttobezügen und zwei Sonderzahlungen in derselben Bruttohöhe. Sie berücksichtigt keine Kinder, Pendlerbegünstigungen, Sachbezüge, individuellen Freibeträge oder besonderen Altersbefreiungen.</p><p class="scope-warning">Noch nicht unabhängig fachlich freigegeben. Nicht für Lohnabrechnungen oder finanzielle Entscheidungen verwenden. Abweichende Beschäftigungs- und Lebenssituationen sind nicht abgedeckt.</p></div>
    </section>
    <section id="transparency" class="transparency shell" aria-label="Transparenz und Datenschutz">
      <article><span class="card-number">01</span><h3>Lokal statt Cloud</h3><p>Deine Eingaben werden im Browser verarbeitet. Keine Übertragung an einen Rechenserver, kein Konto, keine Analysewerkzeuge und keine Speicherung durch diese Anwendung. Nach dem Neuladen sind deine Eingaben weg.</p></article>
      <article><span class="card-number">02</span><h3>Offener Rechenkern</h3><p>Die Oberfläche nutzt denselben separat austauschbaren TypeScript-Kern. Keine versteckten Rechentabellen im Frontend. Quellen und Regelwerksversion werden bei verfügbaren Ergebnissen angezeigt.</p></article>
      <article><span class="card-number">03</span><h3>Grenzen sichtbar</h3><p>2027 und nicht unterstützte Fälle liefern keine scheinpräzisen Zahlen. Diese Vorschau ersetzt keine individuelle steuerliche, sozialversicherungsrechtliche oder arbeitsrechtliche Beratung.</p></article>
    </section>
  </main>
  <footer class="site-footer shell"><p><strong>bruttonetto AT</strong> · Offene Referenzanwendung</p><p>Frontend: MIT · Rechenkern: LGPL-3.0-only<br>Zwingende gesetzliche Rechte bleiben unberührt.</p></footer>
</template>
