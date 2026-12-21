// Test double for @forge/react: every UI Kit component renders as a host element of the same name,
// so react-test-renderer can render the app's screens in Node. Element-valued props (actions,
// emptyView, ...) are rendered too, and DynamicTable renders its cells, so all JSX is exercised.
import React from 'react';

const forge = () => globalThis.__forge || (globalThis.__forge = {});

function host(name) {
  const C = ({ children, ...props }) => {
    const extra = [];
    for (const [k, v] of Object.entries(props)) {
      if (React.isValidElement(v) || (Array.isArray(v) && v.some((x) => React.isValidElement(x)))) extra.push(React.createElement(`prop-${k}`, { key: `prop-${k}` }, v));
    }
    return React.createElement(name, props, children, ...extra);
  };
  C.displayName = name;
  return C;
}

export const DynamicTable = ({ head, rows = [], emptyView, caption, ...props }) => {
  const keys = new Set();
  for (const r of rows) {
    if (r.key === undefined || r.key === null) console.error(`DynamicTable row without a key: ${JSON.stringify(r).slice(0, 120)}`);
    else if (keys.has(r.key)) console.error(`DynamicTable duplicate row key ${r.key}`);
    else keys.add(r.key);
  }
  return React.createElement('DynamicTable', props,
    caption ? React.createElement('caption', null, caption) : null,
    head ? React.createElement('thead', null, head.cells.map((c, i) => React.createElement('th', { key: c.key ?? i, width: c.width }, c.content))) : null,
    rows.length ? rows.map((r, i) => React.createElement('tr', { key: r.key ?? i }, r.cells.map((c, j) => React.createElement('td', { key: c.key ?? j }, c.content)))) : (emptyView || null));
};

export const xcss = (style) => style;
export const useProductContext = () => forge().productContext;
export const useTheme = () => ({ colorMode: 'light' });
export const useConfig = () => forge().config;
const ForgeReconciler = { render: (element) => { forge().rendered = element; } };
export default ForgeReconciler;

export const AdfRenderer = host('AdfRenderer');
export const AtlassianIcon = host('AtlassianIcon');
export const AtlassianTile = host('AtlassianTile');
export const Badge = host('Badge');
export const BarChart = host('BarChart');
export const Bleed = host('Bleed');
export const Box = host('Box');
export const Breadcrumbs = host('Breadcrumbs');
export const BreadcrumbsItem = host('BreadcrumbsItem');
export const Button = host('Button');
export const ButtonGroup = host('ButtonGroup');
export const Calendar = host('Calendar');
export const Checkbox = host('Checkbox');
export const CheckboxGroup = host('CheckboxGroup');
export const ChromelessEditor = host('ChromelessEditor');
export const Code = host('Code');
export const CodeBlock = host('CodeBlock');
export const Comment = host('Comment');
export const CommentEditor = host('CommentEditor');
export const DatePicker = host('DatePicker');
export const DonutChart = host('DonutChart');
export const Em = host('Em');
export const EmptyState = host('EmptyState');
export const ErrorMessage = host('ErrorMessage');
export const FileCard = host('FileCard');
export const FilePicker = host('FilePicker');
export const Form = host('Form');
export const FormFooter = host('FormFooter');
export const FormHeader = host('FormHeader');
export const FormSection = host('FormSection');
export const Frame = host('Frame');
export const Heading = host('Heading');
export const HelperMessage = host('HelperMessage');
export const HorizontalBarChart = host('HorizontalBarChart');
export const HorizontalStackBarChart = host('HorizontalStackBarChart');
export const Icon = host('Icon');
export const Image = host('Image');
export const Inline = host('Inline');
export const InlineEdit = host('InlineEdit');
export const Label = host('Label');
export const LineChart = host('LineChart');
export const Link = host('Link');
export const LinkButton = host('LinkButton');
export const List = host('List');
export const ListItem = host('ListItem');
export const LoadingButton = host('LoadingButton');
export const Lozenge = host('Lozenge');
export const Modal = host('Modal');
export const ModalBody = host('ModalBody');
export const ModalFooter = host('ModalFooter');
export const ModalHeader = host('ModalHeader');
export const ModalTitle = host('ModalTitle');
export const ModalTransition = host('ModalTransition');
export const Pagination = host('Pagination');
export const PieChart = host('PieChart');
export const Popup = host('Popup');
export const Pressable = host('Pressable');
export const ProgressBar = host('ProgressBar');
export const ProgressTracker = host('ProgressTracker');
export const Radio = host('Radio');
export const RadioGroup = host('RadioGroup');
export const Range = host('Range');
export const RequiredAsterisk = host('RequiredAsterisk');
export const SectionMessage = host('SectionMessage');
export const SectionMessageAction = host('SectionMessageAction');
export const Select = host('Select');
export const Spinner = host('Spinner');
export const Stack = host('Stack');
export const StackBarChart = host('StackBarChart');
export const Strike = host('Strike');
export const Strong = host('Strong');
export const Tab = host('Tab');
export const TabList = host('TabList');
export const TabPanel = host('TabPanel');
export const Tabs = host('Tabs');
export const Tag = host('Tag');
export const TagGroup = host('TagGroup');
export const Text = host('Text');
export const TextArea = host('TextArea');
export const Textfield = host('Textfield');
export const Tile = host('Tile');
export const TimePicker = host('TimePicker');
export const Toggle = host('Toggle');
export const Tooltip = host('Tooltip');
export const User = host('User');
export const UserGroup = host('UserGroup');
export const UserPicker = host('UserPicker');
export const ValidMessage = host('ValidMessage');
