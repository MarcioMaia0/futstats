const fs = require('fs');
const path = require('path');

// Converter for court SVGs exported with internal CSS classes.
// It generates XML strings with inline attributes and semantic data-court-role
// markers so react-native-svg/SvgXml can render and recolor the artwork.
const basePath = path.join('apps', 'mobile', 'src', 'assets', 'quadras');
const files = [
  ['vertical', 'quadra-vertical.svg'],
  ['horizontal', 'quadra-horizontal.svg'],
  ['goal3d', 'gol-3D-limp.svg'],
];

const colorRoles = new Map([
  ['#001e5f', 'surface'],
  ['#ee1400', 'area'],
  ['#00c93a', 'center-circle'],
  ['#d5d5d5', 'line'],
  ['#7e7e7e', 'outer-surface'],
]);

function parseCss(css) {
  const classes = {};
  const ruleRegex = /\.([\w-]+)\s*\{([^}]+)\}/g;
  let match;

  while ((match = ruleRegex.exec(css))) {
    const [, className, body] = match;
    const attributes = {};

    body
      .split(';')
      .map((declaration) => declaration.trim())
      .filter(Boolean)
      .forEach((declaration) => {
        const separatorIndex = declaration.indexOf(':');

        if (separatorIndex < 0) {
          return;
        }

        const property = declaration.slice(0, separatorIndex).trim();
        const value = declaration.slice(separatorIndex + 1).trim();
        attributes[property] = value;
      });

    classes[className] = attributes;
  }

  return classes;
}

function escapeAttribute(value) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function inlineSvgStyles(prefix, fileName) {
  const filePath = path.join(basePath, fileName);
  let xml = fs.readFileSync(filePath, 'utf8');
  const styleMatch = xml.match(/\s*<style>[\s\S]*?<\/style>\s*/);

  if (!styleMatch) {
    throw new Error(`No CSS <style> block found in ${fileName}.`);
  }

  const classes = parseCss(styleMatch[0]);
  const counters = {};

  xml = xml.replace(styleMatch[0], '\n');
  xml = xml.replace(
    /<([a-zA-Z][\w:-]*)(\s[^<>]*?)?\sclass="([^"]+)"([^<>]*?)(\/?)>/g,
    (match, tag, before = '', classValue, after = '', selfClose = '') => {
      const classNames = classValue.split(/\s+/).filter(Boolean);
      const mergedAttributes = {};

      classNames.forEach((className) => {
        Object.assign(mergedAttributes, classes[className] || {});
      });

      const role = resolveCourtRole(mergedAttributes.fill);

      const inlineAttributes = Object.entries(mergedAttributes)
        .map(([property, value]) => ` ${property}="${escapeAttribute(value)}"`)
        .join('');

      const hookKey = classNames.join('-') || 'item';
      counters[hookKey] = (counters[hookKey] || 0) + 1;
      const existingAttributes = `${before}${after}`;
      const hookAttribute = existingAttributes.includes('data-hook=')
        ? ''
        : ` data-hook="quadra-${prefix}-${tag}-${hookKey}-${String(counters[hookKey]).padStart(3, '0')}"`;
      const roleAttribute = role ? ` data-court-role="${role}"` : '';

      return `<${tag}${before}${inlineAttributes}${hookAttribute}${roleAttribute}${after}${selfClose}>`;
    },
  );

  return xml;
}

function resolveCourtRole(fill) {
  if (!fill) {
    return null;
  }

  return colorRoles.get(fill.trim().toLowerCase()) || null;
}

function toExportName(prefix) {
  if (prefix === 'horizontal') {
    return 'quadraHorizontalSvg';
  }

  if (prefix === 'vertical') {
    return 'quadraVerticalSvg';
  }

  return 'goal3dSvg';
}

const generatedOutput = [
  '/* Generated from quadra-vertical.svg, quadra-horizontal.svg and gol-3D-limp.svg. Edit the SVG source files and regenerate this file when the court artwork changes. */',
  ...files.flatMap(([prefix, fileName]) => [
    `export const ${toExportName(prefix)} = ${JSON.stringify(inlineSvgStyles(prefix, fileName))};`,
    '',
  ]),
].join('\n');

fs.writeFileSync(path.join(basePath, 'quadraSvgXml.ts'), generatedOutput);
