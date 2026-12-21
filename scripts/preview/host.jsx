// Draws a component tree saved by render.mjs (what an Early Warning screen hands to the Atlassian host) with
// the Atlaskit components UI Kit is built on, so a screen can be looked at without the host.
// An approximation: the real host adds its own frame and fonts, and draws some components itself.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Box, Stack, Inline, Text, xcss } from '@atlaskit/primitives';
import Avatar from '@atlaskit/avatar';
import Badge from '@atlaskit/badge';
import Button, { ButtonGroup } from '@atlaskit/button';
import LoadingButton from '@atlaskit/button/loading-button';
import { Checkbox } from '@atlaskit/checkbox';
import { DatePicker, TimePicker } from '@atlaskit/datetime-picker';
import DynamicTable from '@atlaskit/dynamic-table';
import EmptyState from '@atlaskit/empty-state';
import { Label, HelperMessage, RequiredAsterisk } from '@atlaskit/form';
import Heading from '@atlaskit/heading';
import Link from '@atlaskit/link';
import Lozenge from '@atlaskit/lozenge';
import Modal, { ModalBody, ModalFooter, ModalHeader, ModalTitle, ModalTransition } from '@atlaskit/modal-dialog';
import { ProgressTracker } from '@atlaskit/progress-tracker';
import { RadioGroup } from '@atlaskit/radio';
import SectionMessage, { SectionMessageAction } from '@atlaskit/section-message';
import Select from '@atlaskit/select';
import Spinner from '@atlaskit/spinner';
import Tabs, { Tab, TabList, TabPanel } from '@atlaskit/tabs';
import TextArea from '@atlaskit/textarea';
import Textfield from '@atlaskit/textfield';
import Tooltip from '@atlaskit/tooltip';
import light from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-light.js';
import spacing from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-spacing.js';
import typography from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-typography.js';
import shape from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-shape.js';

const style = document.createElement('style');
style.textContent = [light, spacing, typography, shape].join('\n') + `
  body { margin: 0; font: var(--ds-font-body); color: var(--ds-text); background: var(--ds-surface); }
  ul.cra-list, ol.cra-list { margin: 0; padding-inline-start: 24px; }
  ul.cra-list li + li, ol.cra-list li + li { margin-top: 4px; }
  .cra-drop { border: 2px dashed var(--ds-border); border-radius: 4px; padding: 16px; text-align: center; color: var(--ds-text-subtle); }
`;
document.head.appendChild(style);

const noop = () => {};
const pick = (p, keys) => Object.fromEntries(keys.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));
const isNode = (c) => c && typeof c === 'object';
const isProp = (c) => isNode(c) && typeof c.type === 'string' && c.type.startsWith('prop-');
const textOf = (n) => (n === null || n === undefined ? '' : typeof n === 'string' ? n : (n.children || []).map(textOf).join(''));
// The person in the fixtures is the demo site's admin; their account id was replaced by a fake one.
const PERSON = 'Demo admin';

/** Element-valued props (actions, emptyView, ...) arrive as prop-<name> children. */
function propsFrom(node) {
  const out = {};
  for (const c of node.children || []) if (isProp(c)) out[c.type.slice(5)] = (c.children || []).map((x, i) => draw(x, i));
  return out;
}
const kidsOf = (node) => (node.children || []).filter((c) => !isProp(c)).map((c, i) => draw(c, i));

function table(node, key) {
  const kids = (node.children || []).filter((c) => !isProp(c));
  const head = kids.find((c) => isNode(c) && c.type === 'thead');
  const rows = kids.filter((c) => isNode(c) && c.type === 'tr');
  const caption = kids.find((c) => isNode(c) && c.type === 'caption');
  const rest = kids.filter((c) => !(isNode(c) && ['thead', 'tr', 'caption'].includes(c.type)));
  const cell = (c, i) => ({ key: String(i), width: c.props?.width, content: <>{(c.children || []).map((x, j) => draw(x, j))}</> });
  return (
    <DynamicTable
      key={key}
      caption={caption ? textOf(caption) : undefined}
      head={head ? { cells: (head.children || []).map(cell) } : undefined}
      rows={rows.map((r, i) => ({ key: String(i), cells: (r.children || []).map(cell) }))}
      rowsPerPage={node.props?.rowsPerPage}
      defaultPage={1}
      isLoading={node.props?.isLoading}
      emptyView={rest.length ? <>{rest.map((x, i) => draw(x, i))}</> : undefined}
    />
  );
}

function person(key) {
  return (
    <Inline key={key} space="space.075" alignBlock="center">
      <Avatar size="xsmall" name={PERSON} />
      <Text>{PERSON}</Text>
    </Inline>
  );
}

/** A plain stand-in for UI Kit's charts, which are not published: bars to scale, for layout only. */
function chart(p, key) {
  const horizontal = p.colorAccessor !== undefined;
  const groups = new Map();
  for (const d of p.data) groups.set(d[p.xAccessor], [...(groups.get(d[p.xAccessor]) || []), d]);
  const max = Math.max(1, ...[...groups.values()].map((g) => g.reduce((s, d) => s + d[p.yAccessor], 0)));
  const color = (d) => ((p.colorPalette || []).find((c) => c.key === d[p.colorAccessor]) || { value: '#1868DB' }).value;
  return (
    <div key={key} style={{ height: p.height || 400, boxSizing: 'border-box' }}>
      <strong>{p.title}</strong><div style={{ color: 'var(--ds-text-subtle)' }}>{p.subtitle}</div>
      <div style={{ display: 'flex', flexDirection: horizontal ? 'column' : 'row', gap: 8, alignItems: horizontal ? 'stretch' : 'flex-end', height: (p.height || 400) - 56 }}>
        {[...groups].map(([k, g]) => (horizontal
          ? <div key={k} style={{ display: 'flex', alignItems: 'center' }}><span style={{ width: 180 }}>{k}</span>{g.map((d, i) => <div key={i} style={{ width: `${(d[p.yAccessor] / max) * 75}%`, height: 18, background: color(d) }} />)}</div>
          : <div key={k} style={{ flex: 1, textAlign: 'center' }}><div style={{ height: ((p.height || 400) - 90) * (g[0][p.yAccessor] / max), background: '#1868DB' }} />{k}</div>))}
      </div>
    </div>
  );
}

function draw(node, key) {
  if (node === null || node === undefined) return null;
  if (typeof node === 'string') return node;
  const p = node.props || {};
  const kids = kidsOf(node);
  const extra = propsFrom(node);
  switch (node.type) {
    case 'Box': return <Box key={key} xcss={p.xcss ? xcss(p.xcss) : undefined} {...pick(p, ['padding', 'paddingBlock', 'paddingBlockStart', 'paddingBlockEnd', 'paddingInline', 'paddingInlineStart', 'paddingInlineEnd', 'backgroundColor', 'as'])}>{kids}</Box>;
    case 'Stack': return <Stack key={key} {...pick(p, ['space', 'alignInline', 'alignBlock', 'grow', 'spread'])}>{kids}</Stack>;
    case 'Inline': return <Inline key={key} {...pick(p, ['space', 'alignBlock', 'alignInline', 'spread', 'shouldWrap', 'rowSpace', 'grow'])} separator={p.separator}>{kids}</Inline>;
    case 'Text': return <Text key={key} {...pick(p, ['size', 'color', 'weight', 'align', 'maxLines', 'as'])}>{kids}</Text>;
    case 'Strong': return <strong key={key}>{kids}</strong>;
    case 'Em': return <em key={key}>{kids}</em>;
    case 'Heading': return <Heading key={key} size={p.size || 'medium'} as={p.as}>{kids}</Heading>;
    case 'Button': return <Button key={key} {...pick(p, ['appearance', 'spacing', 'isDisabled', 'isSelected', 'shouldFitContainer'])} onClick={noop}>{kids}</Button>;
    case 'LoadingButton': return <LoadingButton key={key} {...pick(p, ['appearance', 'spacing', 'isDisabled', 'isLoading', 'isSelected', 'shouldFitContainer'])} onClick={noop}>{kids}</LoadingButton>;
    case 'ButtonGroup': return <ButtonGroup key={key}>{kids}</ButtonGroup>;
    case 'Badge': return <Badge key={key} {...pick(p, ['appearance', 'max'])}>{textOf(node)}</Badge>;
    case 'Lozenge': return <Lozenge key={key} {...pick(p, ['appearance', 'isBold', 'maxWidth'])}>{kids}</Lozenge>;
    case 'SectionMessage': return <SectionMessage key={key} {...pick(p, ['appearance', 'title'])} actions={extra.actions}>{kids}</SectionMessage>;
    case 'SectionMessageAction': return <SectionMessageAction key={key} onClick={noop}>{kids}</SectionMessageAction>;
    case 'Spinner': return <Spinner key={key} size={p.size} label={p.label} />;
    case 'Link': return <Link key={key} href={p.href || '#'} target={p.openNewTab ? '_blank' : undefined}>{kids}</Link>;
    case 'List': return p.type === 'ordered' ? <ol key={key} className="cra-list">{kids}</ol> : <ul key={key} className="cra-list">{kids}</ul>;
    case 'ListItem': return <li key={key}>{kids}</li>;
    case 'Tooltip': return <Tooltip key={key} content={typeof p.content === 'string' ? p.content : ''}>{(tp) => <span {...tp}>{kids}</span>}</Tooltip>;
    case 'User': return person(key);
    case 'EmptyState': return <EmptyState key={key} header={p.header} description={p.description} primaryAction={extra.primaryAction} secondaryAction={extra.secondaryAction} />;
    case 'DynamicTable': return table(node, key);
    case 'Label': return <Label key={key} htmlFor={p.labelFor}>{kids}</Label>;
    case 'RequiredAsterisk': return <RequiredAsterisk key={key} />;
    case 'HelperMessage': return <HelperMessage key={key}>{kids}</HelperMessage>;
    case 'Textfield': return <Textfield key={key} {...pick(p, ['isCompact', 'placeholder', 'width', 'isDisabled', 'isInvalid', 'id', 'type'])} value={p.value ?? p.defaultValue ?? ''} onChange={noop} />;
    case 'TextArea': return <TextArea key={key} {...pick(p, ['placeholder', 'isDisabled', 'resize', 'minimumRows', 'maxHeight', 'id'])} value={p.value ?? p.defaultValue ?? ''} onChange={noop} />;
    case 'Select': return <Select key={key} inputId={p.inputId || p.id} options={p.options || []} value={p.value ?? p.defaultValue ?? null} placeholder={p.placeholder} isMulti={p.isMulti} isDisabled={p.isDisabled} onChange={noop} />;
    case 'DatePicker': return <DatePicker key={key} id={p.id} value={p.value || p.defaultValue || ''} placeholder={p.placeholder} onChange={noop} />;
    case 'TimePicker': return <TimePicker key={key} id={p.id} value={p.value || p.defaultValue || ''} placeholder={p.placeholder} timeIsEditable={p.timeIsEditable} onChange={noop} />;
    case 'Checkbox': return <Checkbox key={key} label={p.label} isChecked={Boolean(p.isChecked ?? p.defaultChecked)} isDisabled={p.isDisabled} onChange={noop} />;
    case 'RadioGroup': return <RadioGroup key={key} name={p.name} options={p.options || []} value={p.value ?? p.defaultValue ?? null} onChange={noop} />;
    case 'UserPicker': return (
      <Stack key={key} space="space.050">
        {p.label ? <Label htmlFor={p.name}>{p.label}</Label> : null}
        <Select inputId={p.name} options={[]} value={p.defaultValue ? { label: PERSON, value: 'x' } : null} placeholder={p.placeholder || 'Choose a person'} onChange={noop} />
        {p.description ? <HelperMessage>{p.description}</HelperMessage> : null}
      </Stack>
    );
    case 'FilePicker': return (
      <Stack key={key} space="space.050">
        {p.label ? <Label htmlFor="file">{p.label}</Label> : null}
        <div className="cra-drop">Drag and drop a file here, or <span style={{ color: 'var(--ds-link)' }}>browse</span></div>
        {p.description ? <HelperMessage>{p.description}</HelperMessage> : null}
      </Stack>
    );
    case 'Tabs': return <Tabs key={key} id={p.id || 'tabs'} selected={p.selected ?? 0} onChange={noop}>{kids}</Tabs>;
    case 'TabList': return <TabList key={key}>{kids}</TabList>;
    case 'Tab': return <Tab key={key}>{kids}</Tab>;
    case 'TabPanel': return <TabPanel key={key}>{kids}</TabPanel>;
    case 'ProgressTracker': return <ProgressTracker key={key} {...pick(p, ['items', 'spacing', 'label'])} animated={false} />;
    case 'BarChart': case 'HorizontalStackBarChart': return chart(p, key);
    case 'Frame': return <iframe key={key} title={p.resource} className="cra-frame" src={`/${p.resource}/index.html`} style={{ width: p.width, height: p.height, border: 0 }} />;
    case 'ModalTransition': return <ModalTransition key={key}>{kids}</ModalTransition>;
    case 'Modal': return <Modal key={key} width={p.width} onClose={noop}>{kids}</Modal>;
    case 'ModalHeader': return <ModalHeader key={key}>{kids}</ModalHeader>;
    case 'ModalTitle': return <ModalTitle key={key}>{kids}</ModalTitle>;
    case 'ModalBody': return <ModalBody key={key}>{kids}</ModalBody>;
    case 'ModalFooter': return <ModalFooter key={key}>{kids}</ModalFooter>;
    default:
      return <span key={key} style={{ outline: '2px dashed red' }} title={`unmapped ${node.type}`}>{`[${node.type}] ${textOf(node)}`}</span>;
  }
}

const doc = window.__DOC__;
const trees = Array.isArray(doc) ? doc : [doc];
createRoot(document.getElementById('root')).render(<>{trees.map((t, i) => draw(t, i))}</>);
