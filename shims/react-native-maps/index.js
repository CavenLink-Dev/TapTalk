// Shim for react-native-maps — minimal MapView and Marker for Expo Go
const React = require('react');
const { View } = require('react-native');

function MapView({ style, children, ...props }) {
  return React.createElement(View, { style: [ { backgroundColor: '#e6f0ff' }, style ], ...props }, children || null);
}

function Marker({ children, ...props }) {
  return React.createElement(View, props, children || null);
}

MapView.Marker = Marker;

module.exports = MapView;
module.exports.default = MapView;
module.exports.Marker = Marker;
module.exports.PROVIDER_GOOGLE = 'google';
