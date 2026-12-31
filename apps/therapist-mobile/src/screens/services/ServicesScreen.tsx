import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Clock, Edit3, Plus, Stethoscope } from "lucide-react-native";
import { AlertBanner } from "../../components/AlertBanner";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { Input } from "../../components/Input";
import { LoadingState } from "../../components/LoadingState";
import { ScreenShell } from "../../components/ScreenShell";
import { SERVICE_CATEGORIES } from "../../constants/domain";
import { useAuth } from "../../hooks/useAuth";
import {
  createService,
  deactivateService,
  listMyServices,
  updateService
} from "../../services/therapistApi.service";
import { colors, radii, spacing, typography } from "../../theme/tokens";
import type { PhysioService } from "../../types/api";
import { extractApiError, formatCurrency } from "../../utils/formatters";
import { serviceSchema } from "../../utils/validators";

export function ServicesScreen() {
  const { profile } = useAuth();
  const isVerified = profile?.verificationStatus === "verified";

  const [services, setServices] = useState<PhysioService[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(SERVICE_CATEGORIES[0]);
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadServices = useCallback(async () => {
    setError("");
    try {
      const list = await listMyServices();
      setServices(list || []);
    } catch (err) {
      setError(extractApiError(err, "Could not load your services."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCategory(SERVICE_CATEGORIES[0]);
    setDurationMinutes("60");
    setPrice("");
    setCurrency("INR");
    setDescription("");
    setShowForm(false);
  };

  const startEdit = (service: PhysioService) => {
    setEditingId(service._id);
    setName(service.name);
    setCategory(service.category);
    setDurationMinutes(String(service.durationMinutes));
    setPrice(String(service.price));
    setCurrency(service.currency || "INR");
    setDescription(service.description || "");
    setShowForm(true);
  };

  const handleSaveService = async () => {
    setError("");
    setSuccess("");

    if (!isVerified) {
      setError(
        "Only verified physiotherapists can publish or modify services. Your verification status is currently '" +
          (profile?.verificationStatus || "pending") +
          "'."
      );
      return;
    }

    const parsed = serviceSchema.safeParse({
      name,
      category,
      durationMinutes,
      price,
      currency,
      description
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Please check service inputs.");
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await updateService(editingId, parsed.data);
        setSuccess("Service updated successfully.");
      } else {
        await createService(parsed.data);
        setSuccess("Service published to verified catalog.");
      }
      resetForm();
      await loadServices();
    } catch (err) {
      setError(extractApiError(err, "Unable to save service."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (service: PhysioService) => {
    setBusyId(service._id);
    setError("");
    setSuccess("");
    try {
      if (service.isActive) {
        await deactivateService(service._id);
        setSuccess(`'${service.name}' deactivated.`);
      } else {
        await updateService(service._id, { isActive: true });
        setSuccess(`'${service.name}' reactivated.`);
      }
      await loadServices();
    } catch (err) {
      setError(extractApiError(err, "Could not change service status."));
    } finally {
      setBusyId("");
    }
  };

  return (
    <ScreenShell
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        loadServices();
      }}
    >
      <View style={styles.headerRow}>
        <View style={styles.flexCol}>
          <Text style={styles.title}>Service Offerings</Text>
          <Text style={styles.subtitle}>
            Configure physiotherapy treatments, pricing, and duration.
          </Text>
        </View>
        {isVerified ? (
          <Pressable
            onPress={() => (showForm ? resetForm() : setShowForm(true))}
            style={styles.addBtn}
          >
            <Plus size={18} color={colors.white} />
            <Text style={styles.addBtnText}>
              {showForm ? "Close" : "Add"}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {!isVerified ? (
        <AlertBanner
          type="warning"
          message={`Publishing services is locked until an administrator marks your profile 'Verified' (current status: ${profile?.verificationStatus || "pending"}).`}
        />
      ) : null}

      <AlertBanner type="error" message={error} />
      <AlertBanner type="success" message={success} />

      {showForm ? (
        <Card>
          <Text style={styles.formTitle}>
            {editingId ? "Edit Service" : "Publish New Service"}
          </Text>

          <Input
            label="Service Name"
            placeholder="e.g., Post-ACL Home Rehabilitation"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.fieldLabel}>Category</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsContent}
            style={styles.chipsBar}
          >
            {SERVICE_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.twoCol}>
            <View style={styles.halfCol}>
              <Input
                label="Duration (min)"
                keyboardType="numeric"
                value={durationMinutes}
                onChangeText={setDurationMinutes}
              />
            </View>
            <View style={styles.halfCol}>
              <Input
                label="Price"
                keyboardType="numeric"
                placeholder="1200"
                value={price}
                onChangeText={setPrice}
              />
            </View>
          </View>

          <Input
            label="Currency (ISO 3-letter)"
            autoCapitalize="characters"
            value={currency}
            onChangeText={setCurrency}
          />

          <Input
            label="Description (Optional)"
            placeholder="Describe assessment, exercises, and session scope..."
            multiline
            value={description}
            onChangeText={setDescription}
          />

          <View style={styles.twoCol}>
            <Button
              title="Cancel"
              variant="outline"
              onPress={resetForm}
              style={styles.halfCol}
            />
            <Button
              testID="save-service-button"
              title={editingId ? "Update Service" : "Publish Service"}
              loading={submitting}
              onPress={handleSaveService}
              style={styles.halfCol}
            />
          </View>
        </Card>
      ) : null}

      {loading ? (
        <LoadingState label="Loading your services..." />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No services published yet"
          description={
            isVerified
              ? "Tap Add above to create your first home physiotherapy service."
              : "Complete your clinician profile and wait for admin verification to publish services."
          }
        />
      ) : (
        services.map((service) => (
          <Card key={service._id}>
            <View style={styles.cardTop}>
              <Badge
                label={service.isActive ? "Active" : "Inactive"}
                bg={service.isActive ? "#D1FAE5" : "#F1F5F9"}
                text={service.isActive ? "#047857" : "#475569"}
              />
              <Text style={styles.price}>
                {formatCurrency(service.price, service.currency)}
              </Text>
            </View>

            <Text style={styles.serviceTitle}>{service.name}</Text>
            <Text style={styles.serviceCat}>{service.category}</Text>
            {service.description ? (
              <Text style={styles.serviceDesc}>{service.description}</Text>
            ) : null}

            <View style={styles.durationRow}>
              <Clock size={14} color={colors.slate[500]} />
              <Text style={styles.durationText}>
                {service.durationMinutes} minutes
              </Text>
            </View>

            <View style={styles.twoCol}>
              <Button
                title="Edit"
                variant="outline"
                onPress={() => startEdit(service)}
                style={styles.halfCol}
              />
              <Button
                title={service.isActive ? "Deactivate" : "Reactivate"}
                variant={service.isActive ? "danger" : "secondary"}
                loading={busyId === service._id}
                onPress={() => handleToggleActive(service)}
                style={styles.halfCol}
              />
            </View>
          </Card>
        ))
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  flexCol: {
    flex: 1
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.brand[600],
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.md
  },
  addBtnText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: "700"
  },
  formTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md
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
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm
  },
  price: {
    ...typography.h3,
    color: colors.brand[700],
    fontWeight: "700"
  },
  serviceTitle: {
    ...typography.h3,
    color: colors.textPrimary
  },
  serviceCat: {
    ...typography.small,
    color: colors.brand[700],
    marginBottom: spacing.xs
  },
  serviceDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm
  },
  durationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: spacing.md
  },
  durationText: {
    ...typography.small,
    color: colors.textSecondary
  }
});
