import EmptyState from "@/components/EmptyState";
import IOSSearchBar from "@/components/IOSSearchBar";
import NavBar from "@/components/NavBar";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import { SA_NDIS_VENUES } from "@/constants/data";
import {
  FontSize,
  Fonts,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { directionsUrl, distanceKm, formatDistance, mapsUrl } from "@/lib/geo";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";
import { Venue } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type IoniconName = keyof typeof Ionicons.glyphMap;

const ACCESSIBILITY_FILTERS: {
  id: string;
  label: string;
  icon: IoniconName;
  key: keyof Venue;
}[] = [
  {
    id: "wheelchair",
    label: "Wheelchair",
    icon: "accessibility",
    key: "wheelchair_accessible",
  },
  { id: "hearing", label: "Hearing Loop", icon: "ear", key: "hearing_loop" },
  {
    id: "sensory",
    label: "Sensory Friendly",
    icon: "heart",
    key: "sensory_friendly",
  },
  {
    id: "parking",
    label: "Accessible Parking",
    icon: "car",
    key: "accessible_parking",
  },
];

type VenueWithDistance = Venue & { _distance_km?: number | null };

type ThemeColors = ReturnType<typeof useTheme>["colors"];

function createThemed(colors: ThemeColors) {
  return StyleSheet.create({
    container: { backgroundColor: colors.background },
    header: {
      backgroundColor: colors.surface,
      borderBottomColor: colors.separator,
    },
    title: { color: colors.text },
    subtitle: { color: colors.textSecondary },
    searchWrap: {
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    searchInput: { color: colors.text },
    filterChip: { borderColor: colors.border, backgroundColor: colors.surface },
    filterChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterChipText: { color: colors.textSecondary },
    filterChipTextActive: { color: colors.white },
    emptyTitle: { color: colors.textSecondary },
    emptySubtitle: { color: colors.textMuted },
    venueCard: { backgroundColor: colors.surface, borderColor: colors.border },
    venueName: { color: colors.text },
    distancePill: { backgroundColor: colors.primaryLight },
    distanceText: { color: colors.primary },
    venueAddress: { color: colors.textSecondary },
    badge: { backgroundColor: colors.primaryLight },
    badgeText: { color: colors.primary },
    actionPill: { borderColor: colors.border },
    actionPillPrimary: {
      borderColor: colors.primary,
      backgroundColor: colors.primary,
    },
    actionPillText: { color: colors.primary },
    actionPillTextPrimary: { color: colors.white },
  });
}

export default function VenuesScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);
  const session = useAppStore((s) => s.session);
  const speak = useAppStore((s) => s.speak);

  const [venues, setVenues] = useState<VenueWithDistance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [coords, setCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [locStatus, setLocStatus] = useState<
    "idle" | "requesting" | "granted" | "denied"
  >("idle");

  const loadVenues = useCallback(
    async (kind: "initial" | "refresh" = "initial") => {
      if (!session?.user.id) return;
      if (kind === "initial") setLoading(true);
      else setRefreshing(true);

      const { data } = await supabase.from("venues").select("*").order("name");
      const dbNames = new Set((data ?? []).map((v: Venue) => v.name));
      const seeded = SA_NDIS_VENUES.filter((v) => !dbNames.has(v.name));

      setVenues([
        ...((data ?? []) as VenueWithDistance[]),
        ...(seeded as unknown as VenueWithDistance[]),
      ]);

      if (kind === "initial") setLoading(false);
      else setRefreshing(false);
    },
    [session?.user.id],
  );

  useEffect(() => {
    loadVenues("initial");
  }, [loadVenues]);

  const requestLocation = useCallback(async () => {
    Haptics.selectionAsync().catch(() => {});
    setLocStatus("requesting");
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocStatus("denied");
        toast.error("Location turned off", {
          description:
            "Enable Location in iOS Settings to sort venues by distance.",
        });
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      setLocStatus("granted");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    } catch {
      setLocStatus("denied");
    }
  }, []);

  const filtered = useMemo(() => {
    let results: VenueWithDistance[] = venues.map((v) => ({
      ...v,
      _distance_km: coords
        ? distanceKm(coords.latitude, coords.longitude, v.latitude, v.longitude)
        : null,
    }));
    if (search.trim()) {
      const q = search.toLowerCase();
      results = results.filter(
        (v) =>
          v.name.toLowerCase().includes(q) ||
          (v.address ?? "").toLowerCase().includes(q) ||
          (v.suburb ?? "").toLowerCase().includes(q),
      );
    }
    if (activeFilters.length > 0) {
      results = results.filter((v) =>
        activeFilters.every((f) => {
          const filter = ACCESSIBILITY_FILTERS.find((af) => af.id === f);
          if (!filter) return true;
          return (v as Record<string, unknown>)[filter.key] === true;
        }),
      );
    }
    if (coords) {
      results = [...results].sort((a, b) => {
        const ad = a._distance_km ?? Number.POSITIVE_INFINITY;
        const bd = b._distance_km ?? Number.POSITIVE_INFINITY;
        return ad - bd;
      });
    }
    return results;
  }, [venues, search, activeFilters, coords]);

  const toggleFilter = (id: string) => {
    Haptics.selectionAsync().catch(() => {});
    setActiveFilters((fs) =>
      fs.includes(id) ? fs.filter((f) => f !== id) : [...fs, id],
    );
  };

  const openMaps = (venue: VenueWithDistance) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Linking.openURL(
      mapsUrl({
        name: venue.name,
        latitude: venue.latitude,
        longitude: venue.longitude,
        address: [venue.address, venue.suburb, "SA"].filter(Boolean).join(", "),
        place_id: (venue as Venue & { place_id?: string }).place_id ?? null,
      }),
    );
  };

  const openDirections = (venue: VenueWithDistance) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    Linking.openURL(
      directionsUrl({
        latitude: venue.latitude,
        longitude: venue.longitude,
        name: venue.name,
        address: [venue.address, venue.suburb, "SA"].filter(Boolean).join(", "),
      }),
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom"]}
    >
      <NavBar
        title="Accessible Venues"
        right={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <TouchableOpacity
              onPress={requestLocation}
              accessibilityRole="button"
              accessibilityLabel={
                coords ? "Location enabled" : "Sort venues by distance"
              }
            >
              {locStatus === "requesting" ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons
                  name={coords ? "navigate-circle" : "navigate-circle-outline"}
                  size={26}
                  color={coords ? colors.primary : colors.textSecondary}
                />
              )}
            </TouchableOpacity>
          </View>
        }
      />

      <View style={[styles.header, themed.header]}>
        <Text style={[styles.title, themed.title]} maxFontSizeMultiplier={1.4}>
          Accessible places
        </Text>
        <Text
          style={[styles.subtitle, themed.subtitle]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          {coords
            ? `Sorted by distance from you · ${filtered.length} found`
            : "Tap the navigate icon to sort by distance"}
        </Text>
        <IOSSearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name, suburb"
          accessibilityLabel="Search venues"
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filtersRow}>
            {ACCESSIBILITY_FILTERS.map((f) => {
              const on = activeFilters.includes(f.id);
              return (
                <TouchableOpacity
                  key={f.id}
                  style={[
                    styles.filterChip,
                    themed.filterChip,
                    on && styles.filterChipActive,
                    on && themed.filterChipActive,
                  ]}
                  onPress={() => toggleFilter(f.id)}
                  accessibilityRole="checkbox"
                  accessibilityLabel={f.label}
                  accessibilityState={{ checked: on }}
                >
                  <Ionicons
                    name={f.icon}
                    size={14}
                    color={on ? colors.white : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.filterChipText,
                      themed.filterChipText,
                      on && styles.filterChipTextActive,
                      on && themed.filterChipTextActive,
                    ]}
                    maxFontSizeMultiplier={1.3}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {loading ? (
        <View style={{ padding: 16, gap: 14 }}>
          {[0, 1, 2, 3].map((i) => (
            <CardRowSkeleton key={i} />
          ))}
        </View>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="location-outline"
          title="No venues match"
          subtitle="Try a different search term, or clear some of the accessibility filters."
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, index) => item.id ?? `seed-${index}`}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            refreshing ? (
              <PullToRefreshIndicator refreshing={refreshing} />
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadVenues("refresh")}
              tintColor="transparent"
            />
          }
          renderItem={({ item }) => (
            <VenueCard
              item={item}
              onOpen={() => openMaps(item)}
              onDirections={() => openDirections(item)}
              onSpeak={() => speak(`${item.name} in ${item.suburb}`)}
              onShare={() =>
                Share.share({
                  message: `${item.name}\n${item.address ?? ""}${item.suburb ? `, ${item.suburb}` : ""}${item.phone ? `\nPhone: ${item.phone}` : ""}`,
                  title: item.name,
                }).catch(() => {})
              }
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

function VenueCard({
  item,
  onOpen,
  onDirections,
  onSpeak,
  onShare,
}: {
  item: VenueWithDistance;
  onOpen: () => void;
  onDirections: () => void;
  onSpeak: () => void;
  onShare: () => void;
}) {
  const styles = useStyles();

  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);
  const distanceLabel = formatDistance(item._distance_km ?? null);
  return (
    <TouchableOpacity
      style={[styles.venueCard, themed.venueCard]}
      onPress={onOpen}
      onLongPress={onSpeak}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}${distanceLabel ? `, ${distanceLabel} away` : ""}`}
      accessibilityHint="Tap to open in Maps. Long press to hear the name spoken."
    >
      <View style={styles.venueCardTop}>
        <Text
          style={[styles.venueName, themed.venueName]}
          numberOfLines={2}
          maxFontSizeMultiplier={1.4}
        >
          {item.name}
        </Text>
        {distanceLabel ? (
          <View style={[styles.distancePill, themed.distancePill]}>
            <Ionicons name="walk" size={12} color={colors.primary} />
            <Text
              style={[styles.distanceText, themed.distanceText]}
              maxFontSizeMultiplier={1.2}
            >
              {distanceLabel}
            </Text>
          </View>
        ) : null}
      </View>

      {(item.address || item.suburb) && (
        <View style={styles.metaRow}>
          <Ionicons name="location" size={13} color={colors.textSecondary} />
          <Text
            style={[styles.venueAddress, themed.venueAddress]}
            numberOfLines={2}
            maxFontSizeMultiplier={1.4}
          >
            {[item.address, item.suburb, "SA"].filter(Boolean).join(", ")}
          </Text>
        </View>
      )}

      <View style={styles.badgesRow}>
        {item.wheelchair_accessible && (
          <Badge icon="accessibility" label="Wheelchair" colors={colors} />
        )}
        {item.hearing_loop && (
          <Badge icon="ear" label="Hearing loop" colors={colors} />
        )}
        {item.sensory_friendly && (
          <Badge icon="heart" label="Sensory" colors={colors} />
        )}
        {item.accessible_parking && (
          <Badge icon="car" label="Parking" colors={colors} />
        )}
      </View>

      <View style={styles.actionsRow}>
        {item.phone ? (
          <TouchableOpacity
            style={[styles.actionPill, themed.actionPill]}
            onPress={(e) => {
              e.stopPropagation();
              Linking.openURL(`tel:${item.phone}`);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Call ${item.name}`}
          >
            <Ionicons name="call" size={14} color={colors.primary} />
            <Text
              style={[styles.actionPillText, themed.actionPillText]}
              maxFontSizeMultiplier={1.3}
            >
              Call
            </Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          style={[styles.actionPill, themed.actionPill]}
          onPress={(e) => {
            e.stopPropagation();
            onDirections();
          }}
          accessibilityRole="button"
          accessibilityLabel="Get directions"
        >
          <Ionicons name="navigate" size={14} color={colors.primary} />
          <Text
            style={[styles.actionPillText, themed.actionPillText]}
            maxFontSizeMultiplier={1.3}
          >
            Directions
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionPill, themed.actionPill]}
          onPress={(e) => {
            e.stopPropagation();
            onShare();
          }}
          accessibilityRole="button"
          accessibilityLabel={`Share ${item.name}`}
          accessibilityHint="Opens iOS share sheet"
        >
          <Ionicons name="share-outline" size={14} color={colors.primary} />
          <Text
            style={[styles.actionPillText, themed.actionPillText]}
            maxFontSizeMultiplier={1.3}
          >
            Share
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionPill,
            themed.actionPill,
            styles.actionPillPrimary,
            themed.actionPillPrimary,
          ]}
          onPress={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          accessibilityRole="button"
          accessibilityLabel="Open in Maps"
        >
          <Ionicons name="map" size={14} color={colors.white} />
          <Text
            style={[
              styles.actionPillText,
              themed.actionPillText,
              styles.actionPillTextPrimary,
              themed.actionPillTextPrimary,
            ]}
            maxFontSizeMultiplier={1.3}
          >
            Maps
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

function Badge({
  icon,
  label,
  colors,
}: {
  icon: IoniconName;
  label: string;
  colors: ThemeColors;
}) {
  const styles = useStyles();

  const themed = useMemo(() => createThemed(colors), [colors]);
  return (
    <View style={[styles.badge, themed.badge]} accessibilityLabel={label}>
      <Ionicons name={icon} size={13} color={colors.primary} />
      <Text
        style={[styles.badgeText, themed.badgeText]}
        maxFontSizeMultiplier={1.2}
      >
        {label}
      </Text>
    </View>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },

        navBar: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: Spacing.md,
          height: 44,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.separator,
          backgroundColor: colors.surface,
        },
        navBtn: {
          flexDirection: "row",
          alignItems: "center",
          minWidth: 64,
          gap: 4,
        },
        navBackText: {
          color: colors.primary,
          fontSize: FontSize.lg,
          fontFamily: Fonts.regular,
        },
        navTitle: {
          fontSize: FontSize.lg,
          fontFamily: Fonts.semibold,
          color: colors.text,
        },

        header: {
          backgroundColor: colors.surface,
          paddingHorizontal: Spacing.md,
          paddingTop: Spacing.md,
          paddingBottom: Spacing.sm,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.separator,
        },
        title: {
          fontSize: FontSize.xxl,
          fontFamily: Fonts.bold,
          color: colors.text,
        },
        subtitle: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          color: colors.textSecondary,
          marginBottom: Spacing.sm,
        },

        searchWrap: {
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.xs,
          borderWidth: 1.5,
          borderColor: colors.border,
          borderRadius: Radius.md,
          paddingHorizontal: Spacing.sm,
          height: MIN_TOUCH_TARGET,
          backgroundColor: colors.background,
          marginBottom: Spacing.sm,
        },
        searchInput: {
          flex: 1,
          fontSize: FontSize.md,
          color: colors.text,
          fontFamily: Fonts.regular,
        },

        filtersRow: { flexDirection: "row", gap: Spacing.sm, paddingBottom: 4 },
        filterChip: {
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          borderRadius: Radius.full,
          borderWidth: 1.5,
          borderColor: colors.border,
          paddingHorizontal: Spacing.md,
          height: 36,
          justifyContent: "center",
          backgroundColor: colors.surface,
        },
        filterChipActive: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        filterChipText: {
          fontSize: FontSize.xs,
          color: colors.textSecondary,
          fontFamily: Fonts.semibold,
        },
        filterChipTextActive: { color: colors.white },

        empty: {
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: Spacing.xl,
          gap: 8,
        },
        emptyTitle: {
          fontSize: FontSize.xl,
          fontFamily: Fonts.bold,
          color: colors.textSecondary,
        },
        emptySubtitle: {
          fontSize: FontSize.md,
          fontFamily: Fonts.regular,
          color: colors.textMuted,
          textAlign: "center",
          lineHeight: 22,
        },

        listContent: {
          padding: Spacing.md,
          gap: Spacing.sm,
          paddingBottom: 140,
        },

        venueCard: {
          backgroundColor: colors.surface,
          borderRadius: Radius.card,
          padding: Spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
          gap: Spacing.xs,
          ...Shadow.sm,
        },
        venueCardTop: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: Spacing.sm,
        },
        venueName: {
          flex: 1,
          fontSize: FontSize.lg,
          fontFamily: Fonts.bold,
          color: colors.text,
        },
        distancePill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          backgroundColor: colors.primaryLight,
          borderRadius: Radius.full,
          paddingHorizontal: 8,
          paddingVertical: 3,
        },
        distanceText: {
          fontSize: FontSize.xs,
          fontFamily: Fonts.bold,
          color: colors.primary,
        },

        metaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
        venueAddress: {
          flex: 1,
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          color: colors.textSecondary,
        },

        badgesRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 6,
          marginTop: 4,
        },
        badge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          backgroundColor: colors.primaryLight,
          borderRadius: Radius.full,
          paddingHorizontal: 8,
          paddingVertical: 3,
        },
        badgeText: {
          fontSize: FontSize.xs,
          fontFamily: Fonts.semibold,
          color: colors.primary,
        },

        actionsRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 6,
          marginTop: Spacing.xs,
        },
        actionPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          borderWidth: 1.5,
          borderColor: colors.border,
          borderRadius: Radius.full,
          paddingHorizontal: 12,
          height: 36,
        },
        actionPillPrimary: {
          borderColor: colors.primary,
          backgroundColor: colors.primary,
        },
        actionPillText: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.semibold,
          color: colors.primary,
        },
        actionPillTextPrimary: { color: colors.white },
      }),
    [colors],
  );
}

import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
