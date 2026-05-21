// Expo Go preview shim for react-native-purchases-ui.
const React = require("react");
const { View } = require("react-native");

function Offerings(props) {
  return React.createElement(View, props, props.children || null);
}

function PurchaseButton(props) {
  return React.createElement(View, props, props.children || null);
}

function Paywall(props) {
  return React.createElement(View, props, props.children || null);
}

function CustomerCenterView(props) {
  return React.createElement(View, props, props.children || null);
}

const PAYWALL_RESULT = {
  NOT_PRESENTED: "NOT_PRESENTED",
  ERROR: "ERROR",
  CANCELLED: "CANCELLED",
  PURCHASED: "PURCHASED",
  RESTORED: "RESTORED",
};

async function presentPaywall() {
  return PAYWALL_RESULT.CANCELLED;
}

async function presentPaywallIfNeeded() {
  return PAYWALL_RESULT.NOT_PRESENTED;
}

async function presentCustomerCenter() {
  return { status: "NOT_PRESENTED" };
}

module.exports = {
  Offerings,
  PurchaseButton,
  Paywall,
  CustomerCenterView,
  PAYWALL_RESULT,
  presentPaywall,
  presentPaywallIfNeeded,
  presentCustomerCenter,
};
module.exports.default = module.exports;
