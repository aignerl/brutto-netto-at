<!-- SPDX-License-Identifier: MIT -->
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { formatMoney, formatMonths, marginalThreshold, normalizeGross, normalizeOptionalAmount, runCalculation, YEARS, type ExperimentalResult, type Request, type Result } from './adapter';
type StateId = Exclude<Request['region'], 'other'>;
type Share = '1' | '0.5' | '0.75' | '0.25';
interface ChildForm { share: Share; underFrom: number; underTo: number; hasUnder: boolean; hasOver: boolean; overFrom: number; overTo: number }
const year = ref<number>(2026);
const gross = ref('3500');
const state = ref<StateId>('vienna');
const states: { id: StateId; label: string }[] = [
  { id: 'burgenland', label: 'Burgenland' }, { id: 'carinthia', label: 'Kärnten' }, { id: 'lower-austria', label: 'Niederösterreich' },
  { id: 'upper-austria', label: 'Oberösterreich' }, { id: 'salzburg', label: 'Salzburg' }, { id: 'styria', label: 'Steiermark' },
  { id: 'tyrol', label: 'Tirol' }, { id: 'vorarlberg', label: 'Vorarlberg' }, { id: 'vienna', label: 'Wien' },
];
const employmentStart = ref<'' | 'on-or-before-2026-12-31' | 'from-2027-01-01'>('');
// Marginal employment: the core decides by the year's threshold; the UI only forwards explicit confirmations.
const employmentType = ref<'full' | 'marginal'>('full');
const marginal = reactive({ noOtherEmployment: false, noOtherIncome: false, noExceptionCase: false });
const thresholdLabel = computed(() => { const t = marginalThreshold(year.value); return t ? formatMoney(t) : 'nicht hinterlegt'; });
const details = reactive({
  category: 'salaried' as 'salaried' | 'wage-earner',
  benefit: '', allowance: '',
  specialPaymentRollup: false,
  soleKind: '' as '' | 'sole-earner' | 'single-parent', soleChildren: 1,
  commuter: false, commuterType: 'small' as 'small' | 'large', distanceKm: 25, days: '11+' as '11+' | '8-10' | '4-7',
  children: [] as ChildForm[],
});
const months = Array.from({ length: 12 }, (_, i) => i + 1);
const shares = computed<Share[]>(() => (year.value >= 2027 ? ['1', '0.5', '0.75', '0.25'] : ['1', '0.5']));
const shareLabels: Record<Share, string> = { '1': 'zur Gänze', '0.5': 'zur Hälfte', '0.75': '75 %', '0.25': '25 %' };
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
watch([year, gross, state, employmentStart, employmentType, marginal, details], () => { result.value = null; inputError.value = ''; }, { deep: true });
watch(year, y => { if (y < 2027) { employmentStart.value = ''; details.children.forEach(c => { if (c.share === '0.75' || c.share === '0.25') c.share = '1'; }); } });
function addChild() { details.children.push({ share: '1', hasUnder: true, underFrom: 1, underTo: 12, hasOver: false, overFrom: 1, overTo: 12 }); }
function removeChild(i: number) { details.children.splice(i, 1); }
function fail(message: string) { result.value = null; inputError.value = message; }
function submit() {
  inputError.value = '';
  const amount = normalizeGross(gross.value);
  if (amount === null) return fail('Bitte einen positiven Betrag mit höchstens zwei Nachkommastellen eingeben, z. B. 3500 oder 3500,50. Keine Tausendertrennzeichen.');
  const benefit = normalizeOptionalAmount(details.benefit);
  const allowance = normalizeOptionalAmount(details.allowance);
  if (benefit === null || allowance === null) return fail('Sachbezug und Freibetrag: leer lassen oder Betrag mit höchstens zwei Nachkommastellen, ohne Tausendertrennzeichen.');
  const request: Request = { year: year.value, grossMonthly: amount, region: state.value, employmentCategory: details.category };
  if (year.value >= 2027 && employmentStart.value) request.employmentStart = employmentStart.value;
  if (employmentType.value === 'marginal') {
    if (!marginal.noOtherEmployment || !marginal.noOtherIncome || !marginal.noExceptionCase)
      return fail('Geringfügige Beschäftigung: Berechnet wird nur der einfache Fall. Bitte alle drei Voraussetzungen bestätigen, sonst ist kein Ergebnis möglich.');
    request.marginalEmployment = { ...marginal };
  }
  if (benefit !== undefined) request.benefitInKindMonthly = benefit;
  if (allowance !== undefined) request.taxAllowanceAnnual = allowance;
  if (details.specialPaymentRollup) request.specialPaymentRollup = true;
  if (details.soleKind) request.soleEarner = { kind: details.soleKind, children: Number(details.soleChildren) };
  if (details.commuter) request.commuter = { type: details.commuterType, distanceKm: Number(details.distanceKm), daysPerMonth: details.days };
  if (details.children.length) request.children = details.children.map(c => ({
    share: c.share,
    ...(c.hasUnder ? { under18Months: { from: Number(c.underFrom), to: Number(c.underTo) } } : {}),
    ...(c.hasOver ? { over18Months: { from: Number(c.overFrom), to: Number(c.overTo) } } : {}),
  }));
  result.value = runCalculation(request);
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
      <p class="status-pill"><span aria-hidden="true">◌</span> Experimentelle Vorschau · 2026 und 2027</p>
    </section>

    <section id="calculator" class="calculator shell" aria-label="Brutto-Netto-Rechner">
      <form class="input-panel panel" @submit.prevent="submit" novalidate>
        <div class="panel-kicker">01 / DEINE ANGABEN</div>
        <h2>Dein Gehalt im Überblick</h2>
        <p class="subtle">Ganzjährig, zwölf gleiche Monatsbezüge plus zwei Sonderzahlungen. Vollversichert unter 60 bis 12.500 € Monatsbrutto oder geringfügig (einfacher Fall). Optionale Angaben unter „Weitere Faktoren“.</p>
        <fieldset class="employment-type"><legend>Art der Beschäftigung</legend>
          <label><input v-model="employmentType" type="radio" value="full" name="employment-type"> Vollversichert (über der Geringfügigkeitsgrenze)</label>
          <label><input v-model="employmentType" type="radio" value="marginal" name="employment-type"> Geringfügig (bis {{ thresholdLabel }} Monatsbrutto im Jahr {{ year }})</label>
          <div v-if="employmentType === 'marginal'" class="marginal-confirm">
            <p class="field-help">Nur ein einziges geringfügiges Dienstverhältnis über volle Kalendermonate. Die Grenze gilt für das laufende Monatsentgelt aus Geld- und Sachbezügen, Sonderzahlungen zählen nicht mit. Ohne alle drei Bestätigungen wird nicht gerechnet.</p>
            <label><input v-model="marginal.noOtherEmployment" type="checkbox"> Im ganzen Jahr keine weitere Beschäftigung (auch keine zweite geringfügige)</label>
            <label><input v-model="marginal.noOtherIncome" type="checkbox"> Keine weiteren Einkünfte (z. B. Pension, Arbeitslosengeld, Kinderbetreuungsgeld, selbständige Einkünfte)</label>
            <label><input v-model="marginal.noExceptionCase" type="checkbox"> Kein Lehrverhältnis, keine Hausbesorgertätigkeit, keine Kurzarbeit, und das Dienstverhältnis beginnt oder endet nicht im Lauf eines Kalendermonats (nur volle Monate)</label>
          </div>
        </fieldset>
        <label for="gross" class="field-label">Monatliches Bruttogehalt</label>
        <div class="money-input"><input id="gross" v-model="gross" inputmode="decimal" type="text" autocomplete="off" spellcheck="false" aria-describedby="gross-help input-error" :aria-invalid="!!inputError"><span aria-hidden="true">EUR</span></div>
        <p id="gross-help" class="field-help">12 Monatsgehälter plus 2 Sonderzahlungen in Höhe je eines Monatsbruttos. Ob die Beschäftigung geringfügig sein kann, entscheidet das laufende Monatsentgelt einschließlich Sachbezug. Eingabe ohne Tausendertrennzeichen.</p>
        <div class="field-grid">
          <div><label for="year" class="field-label">Berechnungsjahr</label><select id="year" v-model="year"><option v-for="y in YEARS" :key="y" :value="y">{{ y }} · experimentell</option></select></div>
          <div><label for="state" class="field-label">Bundesland des Beschäftigungsorts</label><select id="state" v-model="state"><option v-for="s in states" :key="s.id" :value="s.id">{{ s.label }}</option></select></div>
        </div>
        <p class="field-help">Der Wohnbauförderungsbeitrag folgt dem Landesgesetz des Beschäftigungsorts (Wien 0,75 %, übrige Länder 0,5 %).</p>
        <div v-if="year >= 2027"><label for="start" class="field-label">Beginn des Dienstverhältnisses</label><select id="start" v-model="employmentStart"><option value="">Bitte wählen (nötig bis 2.751 € Beitragsgrundlage)</option><option value="on-or-before-2026-12-31">Bestand bereits am 31.12.2026</option><option value="from-2027-01-01">Beginnt am 1.1.2027</option></select>
          <p class="field-help">Die Arbeitslosenversicherung bei geringem Einkommen hängt 2027 davon ab (§ 11 Abs. 6 AMPFG).</p></div>
        <details class="advanced"><summary>Weitere Faktoren <span>Optional</span></summary>
          <p>Nur ausfüllen, was laut Erklärung beim Arbeitgeber, Freibetragsmitteilung oder Sachbezugsbewertung bereits feststeht. Anspruchsvoraussetzungen prüft der Rechner nicht.</p>
          <label><input v-model="details.specialPaymentRollup" type="checkbox"> Freiwillige Aufrollung von Urlaubs- und Weihnachtsgeld durch den Arbeitgeber berücksichtigen</label>
          <div class="field-grid">
            <div><label for="category" class="field-label">Beschäftigtengruppe</label><select id="category" v-model="details.category"><option value="salaried">Angestellte</option><option value="wage-earner">Arbeiter</option></select></div>
            <div><label for="benefit" class="field-label">Sachbezug pro Monat (bewertet)</label><input id="benefit" v-model="details.benefit" inputmode="decimal" type="text" autocomplete="off" placeholder="leer = keiner"></div>
            <div><label for="allowance" class="field-label">Freibetrag laut Mitteilung (Jahresbetrag)</label><input id="allowance" v-model="details.allowance" inputmode="decimal" type="text" autocomplete="off" placeholder="leer = keiner, sonst ab 90"></div>
          </div>
          <fieldset><legend>Alleinverdiener-/Alleinerzieherabsetzbetrag</legend>
            <div class="field-grid">
              <div><label for="sole-kind" class="field-label">Absetzbetrag</label><select id="sole-kind" v-model="details.soleKind"><option value="">keiner</option><option value="sole-earner">Alleinverdiener</option><option value="single-parent">Alleinerzieher</option></select></div>
              <div v-if="details.soleKind"><label for="sole-children" class="field-label">Kinder (§ 106 Abs. 1 EStG)</label><input id="sole-children" v-model.number="details.soleChildren" type="number" min="1" max="20" step="1"></div>
            </div>
          </fieldset>
          <fieldset><legend>Pendlerpauschale und Pendlereuro</legend>
            <label><input type="checkbox" v-model="details.commuter"> Anspruch auf Pendlerpauschale</label>
            <div v-if="details.commuter" class="field-grid">
              <div><label for="commuter-type" class="field-label">Öffentliches Verkehrsmittel</label><select id="commuter-type" v-model="details.commuterType"><option value="small">zumutbar (kleines)</option><option value="large">unzumutbar (großes)</option></select></div>
              <div><label for="distance" class="field-label">Einfache Strecke in km</label><input id="distance" v-model.number="details.distanceKm" type="number" min="1" max="1000" step="1"></div>
              <div><label for="days" class="field-label">Fahrtage pro Monat</label><select id="days" v-model="details.days"><option value="11+">11 oder mehr</option><option value="8-10">8 bis 10</option><option value="4-7">4 bis 7</option></select></div>
            </div>
          </fieldset>
          <fieldset><legend>Familienbonus Plus</legend>
            <div v-for="(child, i) in details.children" :key="i" class="child-row" :aria-label="`Kind ${i + 1}`" role="group">
              <div class="field-grid">
                <div><label :for="`share-${i}`" class="field-label">Kind {{ i + 1 }}: Anteil</label><select :id="`share-${i}`" v-model="child.share"><option v-for="sh in shares" :key="sh" :value="sh">{{ shareLabels[sh] }}</option></select></div>
                <div><label><input type="checkbox" v-model="child.hasUnder"> Monate bis zum 18. Geburtstag</label>
                  <div v-if="child.hasUnder" class="month-range"><select :aria-label="`Kind ${i + 1} unter 18 von`" v-model.number="child.underFrom"><option v-for="m in months" :key="m" :value="m">{{ m }}</option></select> bis <select :aria-label="`Kind ${i + 1} unter 18 bis`" v-model.number="child.underTo"><option v-for="m in months" :key="m" :value="m">{{ m }}</option></select></div></div>
                <div><label><input type="checkbox" v-model="child.hasOver"> Monate nach dem 18. Geburtstag</label>
                  <div v-if="child.hasOver" class="month-range"><select :aria-label="`Kind ${i + 1} ab 18 von`" v-model.number="child.overFrom"><option v-for="m in months" :key="m" :value="m">{{ m }}</option></select> bis <select :aria-label="`Kind ${i + 1} ab 18 bis`" v-model.number="child.overTo"><option v-for="m in months" :key="m" :value="m">{{ m }}</option></select></div></div>
              </div>
              <button type="button" class="link-button" @click="removeChild(i)">Kind {{ i + 1 }} entfernen</button>
            </div>
            <button type="button" class="link-button" @click="addChild">Kind hinzufügen</button>
            <p class="field-help">75 % / 25 % erst ab 2027 und nur ohne Kind unter vier Jahren im Haushalt. Kindermehrbetrag nur in der Veranlagung.</p>
          </fieldset>
          <p class="field-help">Nicht unterstützt: unterjähriger Eintritt oder Austritt, Lehrverhältnisse, Altersbefreiungen, Mehrfachbeschäftigung, Detailangaben bei geringfügiger Beschäftigung, Dienstgeberkosten, Netto-Brutto-Suche.</p>
        </details>
        <p v-if="inputError" id="input-error" role="alert" class="error-message">{{ inputError }}</p>
        <button type="submit" class="calculate-button">Netto berechnen <span aria-hidden="true">→</span></button>
        <p class="privacy-line"><span aria-hidden="true">⌂</span> Die Berechnung bleibt auf deinem Gerät.</p>
      </form>

      <section class="result-panel panel" aria-label="Berechnungsergebnis" aria-live="polite" aria-atomic="true">
        <div class="panel-kicker">02 / DEIN ERGEBNIS</div>
        <template v-if="success && activeAmounts">
          <div class="result-heading"><h2>{{ viewLabels[view] }}</h2><span class="small-badge">{{ success.year }} · {{ success.employmentType === 'marginal' ? 'geringfügig · ' : '' }}experimentell</span></div>
          <p v-if="success.employmentType === 'marginal'" class="field-help" data-testid="marginal-note">Geringfügige Beschäftigung: Bei der laufenden Auszahlung entspricht Netto dem Brutto. Das gilt nur, solange dies dein einziges Dienstverhältnis ist und du keine weiteren Einkünfte hast. Sonst sind nachträgliche Beitragsvorschreibungen der ÖGK oder eine Pflichtveranlagung möglich, die hier nicht berechnet werden.</p>
          <p class="net-label">Netto {{ view === 'annual' ? 'im Jahr' : view === 'monthly' ? 'im laufenden Monat' : 'dieser Sonderzahlung' }}</p>
          <p class="net-amount" :class="{ 'amount-long': formatMoney(activeAmounts.net).length > 16 }" data-testid="net-amount">{{ formatMoney(activeAmounts.net) }}</p>
          <div class="result-tabs" role="group" aria-label="Ergebniszeitraum">
            <button v-for="(label, key) in viewLabels" :key="key" type="button" :aria-pressed="view === key" @click="view = key">{{ label }}</button>
          </div>
          <dl class="breakdown"><div v-for="row in rows" :key="row.key" :class="{ total: row.key === 'net' }"><dt>{{ row.label }}</dt><dd>{{ formatMoney(activeAmounts[row.key]) }}</dd></div></dl>
          <div v-if="success.monthlyVaries && success.monthlyPeriods" class="periods"><h3>Monate mit unterschiedlichem Ergebnis</h3>
            <table><thead><tr><th scope="col">Monate</th><th scope="col">Familienbonus</th><th scope="col">Lohnsteuer</th><th scope="col">Netto</th></tr></thead>
              <tbody><tr v-for="p in success.monthlyPeriods" :key="p.months.join()"><td>{{ formatMonths(p.months) }}</td><td>{{ formatMoney(p.familyBonus) }}</td><td>{{ formatMoney(p.amounts.incomeTax) }}</td><td>{{ formatMoney(p.amounts.net) }}</td></tr></tbody></table></div>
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
      <div class="scope-content"><p>Diese experimentelle Version betrachtet die Jahre 2026 und 2027 mit zwölf gleich hohen laufenden Bruttobezügen und zwei Sonderzahlungen in derselben Bruttohöhe. Optional: Familienbonus Plus, Alleinverdiener-/Alleinerzieherabsetzbetrag, Pendlerpauschale und Pendlereuro, Sachbezug und Freibetrag laut Mitteilung. Geringfügige Beschäftigung nur im einfachen Fall eines einzigen Dienstverhältnisses ohne weitere Beschäftigungen oder Einkünfte und ohne Detailangaben. Keine Altersbefreiungen, kein unterjähriger Eintritt, keine Dienstgeberkosten.</p><p class="scope-warning">Noch nicht unabhängig fachlich freigegeben. Nicht für Lohnabrechnungen oder finanzielle Entscheidungen verwenden. Abweichende Beschäftigungs- und Lebenssituationen sind nicht abgedeckt.</p></div>
    </section>
    <section id="transparency" class="transparency shell" aria-label="Transparenz und Datenschutz">
      <article><span class="card-number">01</span><h3>Lokal statt Cloud</h3><p>Deine Eingaben werden im Browser verarbeitet. Keine Übertragung an einen Rechenserver, kein Konto, keine Analysewerkzeuge und keine Speicherung durch diese Anwendung. Nach dem Neuladen sind deine Eingaben weg.</p></article>
      <article><span class="card-number">02</span><h3>Offener Rechenkern</h3><p>Die Oberfläche nutzt denselben separat austauschbaren TypeScript-Kern. Keine versteckten Rechentabellen im Frontend. Quellen und Regelwerksversion werden bei verfügbaren Ergebnissen angezeigt.</p></article>
      <article><span class="card-number">03</span><h3>Grenzen sichtbar</h3><p>Nicht belegte Jahre und nicht unterstützte Fälle liefern keine scheinpräzisen Zahlen. Diese Vorschau ersetzt keine individuelle steuerliche, sozialversicherungsrechtliche oder arbeitsrechtliche Beratung.</p></article>
    </section>
  </main>
  <footer class="site-footer shell"><p><strong>bruttonetto AT</strong> · Offene Referenzanwendung</p><p>Frontend: MIT · Rechenkern: LGPL-3.0-only<br>Zwingende gesetzliche Rechte bleiben unberührt.</p></footer>
</template>
