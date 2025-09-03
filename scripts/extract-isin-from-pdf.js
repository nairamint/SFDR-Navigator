#!/usr/bin/env node

/**
 * Extract ISINs (and convert US CUSIPs to ISINs) from a holdings PDF
 * and update payloads/impax_core_bond_msci_pai.json with expanded proxies.
 */

const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');

function alphanumOnly(str) {
  return str.replace(/[^0-9A-Z]/gi, '').toUpperCase();
}

// Convert a US CUSIP (9 chars) to an ISIN using ISO 6166 algorithm
function cusipToUsIsin(cusip) {
  const base = `US${cusip.toUpperCase()}`; // 11 characters before ISIN check digit
  // Expand letters: A=10 ... Z=35
  const expanded = base
    .split('')
    .map((ch) => {
      if (/[A-Z]/.test(ch)) {
        return (ch.charCodeAt(0) - 55).toString();
      }
      return ch;
    })
    .join('');

  // Luhn mod 10
  const digits = expanded
    .split('')
    .map((d) => parseInt(d, 10));
  // Double alternate digits starting from the right (second from right)
  // Implementation follows ISO 6166 (same as ISIN check digit computation)
  let sum = 0;
  for (let i = digits.length - 1, alt = true; i >= 0; i--, alt = !alt) {
    let val = digits[i];
    if (alt) {
      val *= 2;
    }
    // add digits of val
    sum += Math.floor(val / 10) + (val % 10);
  }
  const check = (10 - (sum % 10)) % 10;
  return `${base}${check}`;
}

function extractCandidatesFromText(text) {
  const candidates = new Set();

  // Direct ISIN pattern
  const isinRegex = /\b[A-Z]{2}[A-Z0-9]{9}[0-9]\b/g;
  const directMatches = text.match(isinRegex) || [];
  directMatches.forEach((m) => candidates.add(m));

  // CUSIP pattern: 9 alphanumeric; try to avoid obvious false positives by proximity to words like Note, Bond, MBS, Agency, Coupon
  const cusipRegex = /\b[0-9A-Z]{9}\b/g;
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    if (!/(Note|Bond|Treasury|MBS|Agency|Coupon|Callable|Debenture|Mortgage|GNMA|FNMA|FHLMC|FFCB|IBRD|KfW)/i.test(line)) {
      continue;
    }
    const matches = line.toUpperCase().match(cusipRegex) || [];
    for (const m of matches) {
      if (/^[0-9A-Z]{9}$/.test(m)) {
        try {
          const isin = cusipToUsIsin(m);
          candidates.add(isin);
        } catch {
          // ignore
        }
      }
    }
  }

  return Array.from(candidates);
}

async function extractIsinsFromPdf(pdfPath) {
  const dataBuffer = fs.readFileSync(pdfPath);
  const { text } = await pdf(dataBuffer);
  return extractCandidatesFromText(text);
}

function buildHoldingsFromIsins(isins, defaultWeight = 0.005) {
  return isins.map((isin) => ({
    isin,
    weight: defaultWeight,
    sector: 'Unknown',
    country: 'US',
  }));
}

function mergeHoldings(existing, additions, maxCount = 40) {
  const seen = new Set(existing.map((h) => h.isin));
  const merged = [...existing];
  for (const a of additions) {
    if (merged.length >= maxCount) break;
    if (!seen.has(a.isin)) {
      merged.push(a);
      seen.add(a.isin);
    }
  }
  return merged;
}

async function main() {
  const pdfPath = process.argv[2] || path.join('temp', 'impax_corebond_holdings.pdf');
  const payloadPath = path.join('payloads', 'impax_core_bond_msci_pai.json');

  if (!fs.existsSync(pdfPath)) {
    console.error(`PDF not found: ${pdfPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(payloadPath)) {
    console.error(`Payload not found: ${payloadPath}`);
    process.exit(1);
  }

  console.log(`Extracting identifiers from ${pdfPath} ...`);
  const extractedIsins = await extractIsinsFromPdf(pdfPath);
  const uniqueIsins = Array.from(new Set(extractedIsins)).slice(0, 50);
  console.log(`Found ${uniqueIsins.length} candidate ISINs`);

  const newHoldings = buildHoldingsFromIsins(uniqueIsins);

  const payload = JSON.parse(fs.readFileSync(payloadPath, 'utf8'));
  payload.fundData = payload.fundData || {};
  payload.fundData.holdings = Array.isArray(payload.fundData.holdings) ? payload.fundData.holdings : [];

  const merged = mergeHoldings(payload.fundData.holdings, newHoldings, 60);
  payload.fundData.holdings = merged;

  fs.writeFileSync(payloadPath, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`Updated payload holdings count: ${merged.length}`);
}

main().catch((err) => {
  console.error('Extraction failed:', err);
  process.exit(1);
});


