import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { CalendarOff, Clock, Trash2 } from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import { COMMON_TIMEZONES, DAYS_OF_WEEK } from "../../constants/domain";
import {
  createAvailability,
  createBlockedDate,
  deleteAvailability,
  deleteBlockedDate,
  getMyAvailability,
  listMyBlockedDates,
  updateAvailability
} from "../../services/therapistApi.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import type { AvailabilityRule, BlockedDateRange } from "../../types/api";
import {
  extractApiError,
  formatDateTime,
  getDayLabel,
  getDeviceTimezone
} from "../../utils/formatters";
import { availabilitySchema } from "../../utils/validators";

export function AvailabilityScreen() {
  const [rules, setRules] = useState<AvailabilityRule[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDateRange[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [slotDurationMinutes, setSlotDurationMinutes] = useState("60");
  const [bufferMinutes, setBufferMinutes] = useState("15");
  const [timezone, setTimezone] = useState(getDeviceTimezone());

  const [blockStart, setBlockStart] = useState("");
  const [blockEnd, setBlockEnd] = useState("");
  const [blockReason, setBlockReason] = useState("");

  const [submittingRule, setSubmittingRule] = useState(false);
  const [submittingBlock, setSubmittingBlock] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSchedule = useCallback(async () => {
    setError("");
    try {
      const [availList, blocksList] = await Promise.all([
        getMyAvailability(),
        listMyBlockedDates()
      ]);
      setRules(availList || []);
      setBlockedDates(blocksList || []);
    } catch (err) {
      setError(extractApiError(err, "Could not load availability schedule."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const anyActiveRule = rules.some((r) => r.isActive);

  const handleToggleAcceptingBookings = async (nextVal: boolean) => {
    if (rules.length === 0) {
      setError("Add at least one weekly schedule window first.");
      return;
    }
    setError("");
    setSuccess("");
    try {
      await Promise.all(
        rules.map((r) => updateAvailability(r._id, { isActive: nextVal }))
      );
      setSuccess(
        nextVal
          ? "Weekly schedule rules activated for live booking slots."
          : "All weekly schedule rules paused (offline for new bookings)."
      );
      await loadSchedule();
    } catch (err) {
      setError(extractApiError(err, "Unable to toggle schedule status."));
    }
  };

  const handleAddRule = async () => {
    setError("");
    setSuccess("");
    const parsed = availabilitySchema.safeParse({
      dayOfWeek,
      startTime,
      endTime,
      slotDurationMinutes,
      bufferMinutes,
      timezone
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid schedule window.");
      return;
    }

    setSubmittingRule(true);
    try {
      await createAvailability({
        ...parsed.data,
        isActive: true
      });
      setSuccess("Weekly availability window added.");
      await loadSchedule();
    } catch (err) {
      setError(extractApiError(err, "Could not add availability window."));
    } finally {
      setSubmittingRule(false);
    }
  };

  const handleToggleRule = async (rule: AvailabilityRule) => {
    setBusyId(rule._id);
    setError("");
    try {
      await updateAvailability(rule._id, { isActive: !rule.isActive });
      await loadSchedule();
    } catch (err) {
      setError(extractApiError(err, "Could not update window."));
    } finally {
      setBusyId("");
    }
  };

  const handleDeleteRule = async (id: string) => {
    setBusyId(id);
    setError("");
    try {
      await deleteAvailability(id);
      setSuccess("Schedule window removed.");
      await loadSchedule();
    } catch (err) {
      setError(extractApiError(err, "Could not delete window."));
    } finally {
      setBusyId("");
    }
  };

  const handleAddBlock = async () => {
    setError("");
    setSuccess("");
    const startDt = new Date(blockStart.trim());
    const endDt = new Date(blockEnd.trim());
    if (
      !blockStart.trim() ||
      !blockEnd.trim() ||
      Number.isNaN(startDt.getTime()) ||
      Number.isNaN(endDt.getTime())
    ) {
      setError("Enter valid ISO dates/times (e.g., 2026-12-25T08:00:00Z).");
      return;
    }
    if (endDt <= startDt) {
      setError("Block end time must be strictly after start time.");
      return;
    }

    setSubmittingBlock(true);
    try {
      await createBlockedDate({
        startDateTime: startDt.toISOString(),
        endDateTime: endDt.toISOString(),
        reason: blockReason.trim()
      });
      setBlockStart("");
      setBlockEnd("");
      setBlockReason("");
      setSuccess("Unavailable period added.");
      await loadSchedule();
    } catch (err) {
      setError(extractApiError(err, "Could not add blocked period."));
    } finally {
      setSubmittingBlock(false);
    }
  };

  const handleDeleteBlock = async (id: string) => {
    setBusyId(id);
    setError("");
    try {
      await deleteBlockedDate(id);
      setSuccess("Blocked period removed.");
      await loadSchedule();
    } catch (err) {
      setError(extractApiError(err, "Could not delete blocked period."));
    } finally {
      setBusyId("");
    }
  };

  return (
    <ScreenShell
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        loadSchedule();
      }}
    >
      <Text style={styles.title}>Availability & Schedule</Text>
      <Text style={styles.subtitle}>
        Control your weekly booking windows, buffers, timezone, and blocked dates.
      </Text>

      <AlertBanner type="error" message={error} />
      <AlertBanner type="success" message={success} />

      <Card>
        <View style={styles.statusRow}>
          <View style={styles.flexCol}>
            <Text style={styles.cardHeading}>Booking Availability Status</Text>
            <Text style={styles.cardSub}>
              Controls whether saved weekly schedule rules accept bookings. Real-time
              live GPS presence is reserved for a future backend update.
            </Text>
          </View>
          <Switch
            value={anyActiveRule}
            onValueChange={handleToggleAcceptingBookings}
            trackColor={{ false: colors.slate[300], true: colors.teal[600] }}
          />
        </View>
        <Badge
          label={anyActiveRule ? "Online (Schedule Active)" : "Offline (Paused)"}
          bg={anyActiveRule ? "#D1FAE5" : "#F1F5F9"}
          text={anyActiveRule ? "#047857" : "#475569"}
        />
      </Card>

      <Card>
        <Text style={styles.cardHeading}>Add Weekly Availability Window</Text>

        <Text style={styles.fieldLabel}>Day of Week</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsContent}
          style={styles.chipsBar}
        >
          {DAYS_OF_WEEK.map((d) => {
            const active = dayOfWeek === d.value;
            return (
              <Pressable
                key={d.value}
                onPress={() => setDayOfWeek(d.value)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {d.short}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.twoCol}>
          <View style={styles.halfCol}>
            <Input
              label="Start Time (HH:mm)"
              placeholder="09:00"
              value={startTime}
              onChangeText={setStartTime}
            />
          </View>
          <View style={styles.halfCol}>
            <Input
              label="End Time (HH:mm)"
              placeholder="17:00"
              value={endTime}
              onChangeText={setEndTime}
            />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.halfCol}>
            <Input
              label="Slot Duration (min)"
              keyboardType="numeric"
              value={slotDurationMinutes}
              onChangeText={setSlotDurationMinutes}
            />
          </View>
          <View style={styles.halfCol}>
            <Input
              label="Buffer Time (min)"
              keyboardType="numeric"
              value={bufferMinutes}
              onChangeText={setBufferMinutes}
            />
          </View>
        </View>

        <Text style={styles.fieldLabel}>Timezone (IANA)</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsContent}
          style={styles.chipsBar}
        >
          {COMMON_TIMEZONES.map((tz) => {
            const active = timezone === tz;
            return (
              <Pressable
                key={tz}
                onPress={() => setTimezone(tz)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {tz}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Button
          testID="save-availability-button"
          title="Save Weekly Window"
          loading={submittingRule}
          onPress={handleAddRule}
        />
      </Card>

      <Text style={styles.sectionTitle}>Saved Weekly Windows ({rules.length})</Text>
      {loading ? (
        <LoadingState label="Loading weekly schedule..." />
      ) : rules.length === 0 ? (
        <Card>
          <Text style={styles.muted}>No weekly availability windows configured.</Text>
        </Card>
      ) : (
        rules.map((rule) => (
          <Card key={rule._id}>
            <View style={styles.ruleTop}>
              <View style={styles.flexCol}>
                <Text style={styles.ruleDay}>{getDayLabel(rule.dayOfWeek)}</Text>
                <View style={styles.ruleMetaRow}>
                  <Clock size={14} color={colors.brand[600]} />
                  <Text style={styles.ruleHours}>
                    {rule.startTime} – {rule.endTime} • {rule.slotDurationMinutes}m
                    slot / {rule.bufferMinutes}m buffer ({rule.timezone})
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => handleDeleteRule(rule._id)}
                disabled={busyId === rule._id}
                style={styles.iconBtn}
              >
                <Trash2 size={18} color={colors.danger[600]} />
              </Pressable>
            </View>
            <Button
              title={rule.isActive ? "Pause Window" : "Activate Window"}
              variant="outline"
              loading={busyId === rule._id}
              onPress={() => handleToggleRule(rule)}
              style={styles.toggleRuleBtn}
            />
          </Card>
        ))
      )}

      <Card style={styles.blockCard}>
        <View style={styles.blockHeader}>
          <CalendarOff size={18} color={colors.warning[700]} />
          <Text style={styles.cardHeading}>Block Unavailable Dates</Text>
        </View>
        <Input
          label="Start DateTime (ISO)"
          placeholder="2026-12-25T00:00:00Z"
          value={blockStart}
          onChangeText={setBlockStart}
        />
        <Input
          label="End DateTime (ISO)"
          placeholder="2026-12-26T00:00:00Z"
          value={blockEnd}
          onChangeText={setBlockEnd}
        />
        <Input
          label="Reason (Optional)"
          placeholder="Conference leave, holiday..."
          value={blockReason}
          onChangeText={setBlockReason}
        />
        <Button
          title="Add Blocked Period"
          variant="secondary"
          loading={submittingBlock}
          onPress={handleAddBlock}
        />
      </Card>

      {blockedDates.map((item) => (
        <Card key={item._id}>
          <View style={styles.ruleTop}>
            <View style={styles.flexCol}>
              <Text style={styles.blockTitle}>
                {formatDateTime(item.startDateTime)} →{" "}
                {formatDateTime(item.endDateTime)}
              </Text>
              {item.reason ? (
                <Text style={styles.muted}>{item.reason}</Text>
              ) : null}
            </View>
            <Pressable
              onPress={() => handleDeleteBlock(item._id)}
              style={styles.iconBtn}
            >
              <Trash2 size={18} color={colors.danger[600]} />
            </Pressable>
          </View>
        </Card>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.sm
  },
  flexCol: {
    flex: 1
  },
  cardHeading: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs
  },
  cardSub: {
    ...typography.small,
    color: colors.textSecondary
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.slate[700],
    fontWeight: "600",
    marginBottom: spacing.sm
  },
  chipsBar: {
    marginBottom: spacing.md
  },
  chipsContent: {
    gap: spacing.sm
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white
  },
  chipActive: {
    backgroundColor: colors.brand[600],
    borderColor: colors.brand[600]
  },
  chipText: {
    ...typography.small,
    color: colors.slate[700],
    fontWeight: "600"
  },
  chipTextActive: {
    color: colors.white
  },
  twoCol: {
    flexDirection: "row",
    gap: spacing.sm
  },
  halfCol: {
    flex: 1
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: spacing.sm,
    marginBottom: spacing.sm
  },
  muted: {
    ...typography.caption,
    color: colors.textSecondary
  },
  ruleTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm
  },
  ruleDay: {
    ...typography.bodyMedium,
    fontWeight: "700",
    color: colors.textPrimary
  },
  ruleMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2
  },
  ruleHours: {
    ...typography.small,
    color: colors.textSecondary,
    flex: 1
  },
  iconBtn: {
    padding: spacing.sm
  },
  toggleRuleBtn: {
    marginTop: spacing.md
  },
  blockCard: {
    marginTop: spacing.md
  },
  blockHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  blockTitle: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: "600"
  }
});
