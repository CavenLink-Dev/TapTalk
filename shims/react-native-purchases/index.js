// Expo Go preview shim for react-native-purchases.
// Mirrors the API surface used by the app so subscription flows can be previewed
// without requiring native billing modules.
const listeners = new Set();

const emptyCustomerInfo = {
  entitlements: {
    active: {},
    all: {},
    verification: "NOT_REQUESTED",
  },
  activeSubscriptions: [],
  allPurchasedProductIdentifiers: [],
  latestExpirationDate: null,
  firstSeen: null,
  originalAppUserId: "expo-go-preview-user",
  requestDate: new Date().toISOString(),
  originalPurchaseDate: null,
};

const emptyOffering = {
  identifier: "default",
  serverDescription: "Expo Go preview offering",
  availablePackages: [],
  lifetime: null,
  annual: null,
  sixMonth: null,
  threeMonth: null,
  twoMonth: null,
  monthly: null,
  weekly: null,
};

const LOG_LEVEL = {
  VERBOSE: "VERBOSE",
  DEBUG: "DEBUG",
  INFO: "INFO",
  WARN: "WARN",
  ERROR: "ERROR",
};

const Purchases = {
  setup: async () => {},
  setLogLevel: () => {},
  configure: () => {},
  logIn: async (appUserID) => ({
    customerInfo: emptyCustomerInfo,
    created: false,
    appUserID,
  }),
  logOut: async () => ({ customerInfo: emptyCustomerInfo }),
  getCustomerInfo: async () => emptyCustomerInfo,
  getOfferings: async () => ({
    current: emptyOffering,
    all: { default: emptyOffering },
  }),
  getProducts: async () => [],
  purchasePackage: async () => ({ customerInfo: emptyCustomerInfo }),
  purchaseProduct: async () => ({ customerInfo: emptyCustomerInfo }),
  restorePurchases: async () => emptyCustomerInfo,
  restoreTransactions: async () => emptyCustomerInfo,
  addCustomerInfoUpdateListener: (callback) => {
    if (typeof callback === "function") listeners.add(callback);
    return { remove: () => listeners.delete(callback) };
  },
  removeCustomerInfoUpdateListener: (callback) => {
    listeners.delete(callback);
  },
};

module.exports = Purchases;
module.exports.default = Purchases;
module.exports.LOG_LEVEL = LOG_LEVEL;
