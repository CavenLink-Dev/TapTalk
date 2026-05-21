// Shim for react-native-context-menu-view — renders children and forwards onPress
const React = require('react');
const { TouchableOpacity } = require('react-native');

function ContextMenuView({ children, onPress, ...props }) {
  return React.createElement(TouchableOpacity, { onPress: onPress || (() => {}), activeOpacity: 1, ...props }, children);
}

module.exports = ContextMenuView;
module.exports.ContextMenuView = ContextMenuView;
module.exports.default = ContextMenuView;
