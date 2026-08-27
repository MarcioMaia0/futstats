const fs = require('fs');
const path = require('path');

// One-time converter for court SVGs exported with internal CSS classes.
// It inlines .cls-* rules as SVG attributes and adds data-hook identifiers so
// the assets can be rendered by react-native-svg/SvgXml without relying on CSS.
const basePath = path.join('apps', 'mobile', 'src', 'assets', 'quadras');
const files = [
  ['vertical', 'quadra-vertical.svg'],
  ['horizontal', 'quadra-horizontal.svg'],
];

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

      const inlineAttributes = Object.entries(mergedAttributes)
        .map(([property, value]) => ` ${property}="${escapeAttribute(value)}"`)
        .join('');

      const hookKey = classNames.join('-') || 'item';
      counters[hookKey] = (counters[hookKey] || 0) + 1;
      const existingAttributes = `${before}${after}`;
      const hookAttribute = existingAttributes.includes('data-hook=')
        ? ''
        : ` data-hook="quadra-${prefix}-${tag}-${hookKey}-${String(counters[hookKey]).padStart(3, '0')}"`;

      return `<${tag}${before}${inlineAttributes}${hookAttribute}${after}${selfClose}>`;
    },
  );

  fs.writeFileSync(filePath, xml);
}

files.forEach(([prefix, fileName]) => inlineSvgStyles(prefix, fileName));

const verticalSvg = fs.readFileSync(path.join(basePath, 'quadra-vertical.svg'), 'utf8');
const horizontalSvg = fs.readFileSync(path.join(basePath, 'quadra-horizontal.svg'), 'utf8');
const generatedOutput = [
  '/* Generated from quadra-vertical.svg and quadra-horizontal.svg. Edit the SVG source files and regenerate this file when the court artwork changes. */',
  `export const quadraVerticalSvg = ${JSON.stringify(verticalSvg)};`,
  '',
  `export const quadraHorizontalSvg = ${JSON.stringify(horizontalSvg)};`,
  '',
].join('\n');

fs.writeFileSync(path.join(basePath, 'quadraSvgXml.ts'), generatedOutput);
