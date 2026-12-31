import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { CheckCircle2, CreditCard, Wallet } from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Badge } from "../../components/Badge";
import { Card } from "../../components/Card";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import { listMyBookings } from "../../services/therapistApi.service";
import { colors, spacing, typography } from "../../theme/tokens";
import type { Booking } from "../../types/api";
import { extractApiError } from "../../utils/formatters";

export function EarningsScreen() {
  const [completedVisits, setCompletedVisits] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCompleted = useCallback(async () => {
    setError("");
    try {
      const data = await listMyBookings({ status: "completed", limit: 50 });
      setCompletedVisits(data.bookings || []);
    } catch (err) {
      setError(extractApiError(err, "Unable to load completed visit metrics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompleted();
  }, [loadCompleted]);

  return (
    <ScreenShell>
      <Text style={styles.title}>Earnings & Payouts</Text>
      <Text style={styles.subtitle}>
        Completed appointment activity alongside upcoming settlement features.
      </Text>

      <AlertBanner type="error" message={error} />

      <Card style={styles.noticeCard}>
        <Badge label="Payments Coming Soon" bg="#FEF3C7" text="#B45309" />
        <Text style={styles.noticeText}>
          Payment processing, commissions, and automated clinician payouts are
          planned for a future phase. Only verified completed-visit counts from
          the existing backend are displayed below.
        </Text>
      </Card>

      {loading ? (
        <LoadingState label="Checking completed visits..." />
      ) : (
        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <CheckCircle2 size={20} color={colors.success[600]} />
            <Text style={styles.statValue}>{completedVisits.length}</Text>
            <Text style={styles.statLabel}>Completed Visits</Text>
          </Card>
          <Card style={styles.statCard}>
            <Wallet size={20} color={colors.slate[500]} />
            <Text style={styles.statValue}>Coming Soon</Text>
            <Text style={styles.statLabel}>Total Earnings</Text>
          </Card>
        </View>
      )}

      <Card>
        <View style={styles.rowHeader}>
          <CreditCard size={18} color={colors.slate[600]} />
          <Text style={styles.cardTitle}>Pending Payouts & Ledger</Text>
        </View>
        <Text style={styles.muted}>
          Settlement ledgers, bank payout statuses, and digital receipts will
          appear here once the PhysioCare payments module is enabled.
        </Text>
      </Card>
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
  noticeCard: {
    backgroundColor: colors.warning[50],
    borderColor: colors.warning[100],
    gap: spacing.sm
  },
  noticeText: {
    ...typography.caption,
    color: colors.warning[700]
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.sm
  },
  statCard: {
    flex: 1,
    gap: spacing.xs
  },
  statValue: {
    ...typography.h3,
    color: colors.textPrimary
  },
  statLabel: {
    ...typography.small,
    color: colors.textSecondary
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.xs
  },
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary
  },
  muted: {
    ...typography.caption,
    color: colors.textSecondary
  }
});
