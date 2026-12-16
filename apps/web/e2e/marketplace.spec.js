import { expect, test } from "@playwright/test";

function getFutureDateInfo(daysAhead = 7) {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return {
    dateStr: `${year}-${month}-${day}`,
    dayOfWeek: date.getUTCDay()
  };
}

test.describe("PhysioCare Full-Stack End-to-End Workflows", () => {
  test("executes complete Therapist, Admin, and Patient workflows end-to-end plus responsive checks", async ({
    page
  }) => {
    const { dateStr, dayOfWeek } = getFutureDateInfo(7);
    const adminPassword = process.env.E2E_ADMIN_PASSWORD || "AdminE2EPass123";

    // ------------------------------------------------------------
    // Responsive & Public Pages Check (Desktop, Tablet, Mobile)
    // ------------------------------------------------------------
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 }
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expect(
        page.getByRole("heading", {
          name: /Verified physiotherapy care, delivered to your/i
        })
      ).toBeVisible();
      const overflowInfo = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth
      }));
      expect(overflowInfo.scrollWidth).toBeLessThanOrEqual(
        overflowInfo.clientWidth + 1
      );
    }

    // Verify mobile navbar toggle works at 390px width.
    await page.getByLabel("Toggle navigation menu").click();
    await expect(
      page.getByRole("link", { name: "About", exact: true })
    ).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });

    // ------------------------------------------------------------
    // WORKFLOW B (Part 1): Therapist Registration, Pending Status & Schedule
    // ------------------------------------------------------------
    await page.goto("/register");
    await page.getByRole("button", { name: /Physiotherapist/i }).click();
    await page.getByLabel("Full Name").fill("Dr. E2E Physio");
    await page.getByLabel("Email Address").fill("therapist.e2e@example.com");
    await page.getByLabel("Phone Number").fill("+1 555 800 1001");
    await page.getByLabel("Password", { exact: true }).fill("TherapistPass123");
    await page
      .getByLabel("Confirm Password", { exact: true })
      .fill("TherapistPass123");
    await page.getByRole("button", { name: /Create Account/i }).click();

    await page.waitForURL("**/therapist/overview");
    await expect(
      page.getByText(/Verification Status: Pending/i)
    ).toBeVisible();

    // Unverified therapist cannot publish services.
    await page.getByRole("link", { name: "Services", exact: true }).click();
    await page.waitForURL("**/therapist/services");
    await expect(page.getByText(/Verification Required/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Add New Service/i })
    ).toBeDisabled();

    // Complete therapist profile.
    await page.getByRole("link", { name: /Profile & Credentials/i }).click();
    await page.waitForURL("**/therapist/profile");
    await page.getByLabel("Professional Qualification").fill("MPT Orthopedics");
    await page
      .getByLabel("Primary Specialization")
      .fill("Orthopedic Rehabilitation");
    await page.getByLabel("Years of Experience").fill("5");
    await page.getByLabel("License / Registration Number").fill("E2E-LIC-101");
    await page.getByLabel("Base Consultation Fee (INR)").fill("1200");
    await page.getByLabel("Clinic / Base Address").fill("42 Care Plaza");
    await page.getByLabel("City").fill("Bengaluru");
    await page.getByLabel("State").fill("Karnataka");
    await page
      .getByLabel("Profile Description")
      .fill("Home-visit musculoskeletal rehabilitation.");
    await page.getByRole("button", { name: /Save Profile/i }).click();
    await expect(
      page.getByText(/Professional profile updated successfully/i)
    ).toBeVisible();

    // Configure weekly availability for target future weekday in UTC.
    await page.getByRole("link", { name: "Availability", exact: true }).click();
    await page.waitForURL("**/therapist/availability");
    await page.getByRole("button", { name: /Add Availability Window/i }).click();
    await page.getByLabel("Day of Week").selectOption(String(dayOfWeek));
    await page.getByLabel("Start Time (24h HH:mm)").fill("09:00");
    await page.getByLabel("End Time (24h HH:mm)").fill("13:00");
    await page.getByLabel("Timezone").selectOption("UTC");
    await page.getByRole("button", { name: /Add Window/i }).click();
    await expect(page.getByText("09:00 – 13:00")).toBeVisible();

    await page.getByRole("button", { name: /Sign Out/i }).click();
    await page.waitForURL("**/");

    // ------------------------------------------------------------
    // WORKFLOW C: Admin Login, Review & Approval
    // ------------------------------------------------------------
    await page.goto("/login");
    await page.getByLabel("Email Address").fill("admin.e2e@example.com");
    await page.getByLabel("Password", { exact: true }).fill(adminPassword);
    await page.getByRole("button", { name: /Sign In/i }).click();

    await page.waitForURL("**/admin/overview");
    await expect(page.getByText("Total Therapists")).toBeVisible();

    await page
      .getByRole("link", { name: "Verifications", exact: true })
      .click();
    await page.waitForURL("**/admin/verifications");
    await expect(page.getByText("Dr. E2E Physio")).toBeVisible();
    await page.getByRole("button", { name: /^Review$/i }).click();
    await expect(page.getByText("E2E-LIC-101")).toBeVisible();

    await page.getByLabel("Set Verification Status").selectOption("verified");
    await page
      .getByLabel("Verification Notes (Optional)")
      .fill("Credentials verified in E2E run.");
    await page.getByRole("button", { name: /Update Status/i }).click();
    await expect(
      page.getByText(/Verification status updated to 'verified'/i)
    ).toBeVisible();
    await page.getByRole("button", { name: "Close", exact: true }).click();

    await page.getByRole("button", { name: /Sign Out/i }).click();
    await page.waitForURL("**/");

    // ------------------------------------------------------------
    // WORKFLOW B (Part 2): Verified Therapist Publishes Service
    // ------------------------------------------------------------
    await page.goto("/login");
    await page.getByLabel("Email Address").fill("therapist.e2e@example.com");
    await page.getByLabel("Password", { exact: true }).fill("TherapistPass123");
    await page.getByRole("button", { name: /Sign In/i }).click();

    await page.waitForURL("**/therapist/overview");
    await expect(
      page.getByText(/Verification Status: Verified/i)
    ).toBeVisible();

    await page.getByRole("link", { name: "Services", exact: true }).click();
    await page.getByRole("button", { name: /Add New Service/i }).click();
    await page.getByLabel("Service Name").fill("Home Knee Mobility Session");
    await page.getByLabel("Category").selectOption("Orthopedic");
    await page
      .getByLabel("Description (Optional)")
      .fill("Structured 60-minute home-visit orthopedic session.");
    await page.getByLabel("Duration (mins)").fill("60");
    await page.getByLabel("Price").fill("1500");
    await page.getByRole("button", { name: /Publish Service/i }).click();
    await expect(page.getByText("Home Knee Mobility Session")).toBeVisible();

    await page.getByRole("button", { name: /Sign Out/i }).click();
    await page.waitForURL("**/");

    // ------------------------------------------------------------
    // WORKFLOW A: Patient Registration, Profile, Discovery, Booking & Cancellation
    // ------------------------------------------------------------
    await page.goto("/services");
    await expect(page.getByText("Home Knee Mobility Session")).toBeVisible();

    await page.goto("/therapists");
    await expect(page.getByText("Dr. E2E Physio")).toBeVisible();

    await page.goto("/register");
    await page.getByLabel("Full Name").fill("E2E Patient");
    await page.getByLabel("Email Address").fill("patient.e2e@example.com");
    await page.getByLabel("Phone Number").fill("+1 555 800 2001");
    await page.getByLabel("Password", { exact: true }).fill("PatientPass123");
    await page
      .getByLabel("Confirm Password", { exact: true })
      .fill("PatientPass123");
    await page.getByRole("button", { name: /Create Account/i }).click();

    await page.waitForURL("**/patient/overview");
    await expect(page.getByText(/Welcome back, E2E Patient/i)).toBeVisible();

    // Update patient profile.
    await page.getByRole("link", { name: /Profile & Care Info/i }).click();
    await page.waitForURL("**/patient/profile");
    await page.getByLabel("Home Visit Address").fill("77 Park Lane");
    await page.getByLabel("City").fill("Bengaluru");
    await page.getByLabel("State").fill("Karnataka");
    await page
      .getByLabel(/Medical History/i)
      .fill("Synthetic E2E knee recovery note");
    await page.getByRole("button", { name: /Save Profile/i }).click();
    await expect(
      page.getByText(/Your patient profile has been updated/i)
    ).toBeVisible();

    // Browse services and start booking.
    await page
      .getByRole("link", { name: "Discover Services", exact: true })
      .click();
    await page.waitForURL("**/patient/discover");
    await page.getByRole("button", { name: /Book Appointment/i }).click();
    await page.waitForURL("**/patient/book**");

    await page.getByLabel("3. Appointment Date").fill(dateStr);
    await page.getByLabel("Timezone").selectOption("UTC");
    await page.getByRole("button", { name: /Check Available Slots/i }).click();

    // Book Slot 1 (09:00 - 10:00).
    await page.getByRole("button", { name: /09:00 – 10:00/i }).click();
    await page
      .getByLabel(/Optional Patient Notes/i)
      .fill("First visit synthetic note");
    await page.getByRole("button", { name: /Submit Booking Request/i }).click();
    await expect(page.getByText(/Booking Request Submitted/i)).toBeVisible();
    await expect(page.getByText(/Status: requested/i)).toBeVisible();

    // Book Slot 2 (10:15 - 11:15) so we can verify cancellation too.
    await page.getByRole("button", { name: /Book Another Session/i }).click();
    await page.getByRole("button", { name: /10:15 – 11:15/i }).click();
    await page.getByRole("button", { name: /Submit Booking Request/i }).click();
    await expect(page.getByText(/Booking Request Submitted/i)).toBeVisible();

    // Go to My Appointments and cancel one booking.
    await page.getByRole("button", { name: /View My Appointments/i }).click();
    await page.waitForURL("**/patient/appointments");
    const cancelButtons = page.getByRole("button", { name: /^Cancel$/i });
    await expect(cancelButtons).toHaveCount(2);
    await cancelButtons.first().click();
    await page.getByRole("button", { name: /Confirm Cancellation/i }).click();
    await expect(cancelButtons).toHaveCount(1);
    await expect(
      page.locator("span").filter({ hasText: /^Cancelled$/ }).first()
    ).toBeVisible();

    await page.getByRole("button", { name: /Sign Out/i }).click();
    await page.waitForURL("**/");

    // ------------------------------------------------------------
    // WORKFLOW B (Part 3): Therapist Confirms & Completes Remaining Booking
    // ------------------------------------------------------------
    await page.goto("/login");
    await page.getByLabel("Email Address").fill("therapist.e2e@example.com");
    await page.getByLabel("Password", { exact: true }).fill("TherapistPass123");
    await page.getByRole("button", { name: /Sign In/i }).click();

    await page.waitForURL("**/therapist/overview");
    await page.getByRole("link", { name: "Appointments", exact: true }).click();
    await page.waitForURL("**/therapist/appointments");

    await page.getByRole("button", { name: /^Confirm$/i }).click();
    await expect(page.getByText(/Appointment confirmed/i)).toBeVisible();

    await page.getByRole("button", { name: /Mark En Route/i }).click();
    await page.getByRole("button", { name: /Start Visit/i }).click();
    await page.getByRole("button", { name: /Complete Visit/i }).click();
    await expect(
      page.locator("span").filter({ hasText: /^Completed$/ }).first()
    ).toBeVisible();

    await page.getByRole("button", { name: /Sign Out/i }).click();
    await page.waitForURL("**/");

    // ------------------------------------------------------------
    // WORKFLOW C (Part 2): Admin Verifies Live Booking Overview & Governance
    // ------------------------------------------------------------
    await page.goto("/login");
    await page.getByLabel("Email Address").fill("admin.e2e@example.com");
    await page.getByLabel("Password", { exact: true }).fill(adminPassword);
    await page.getByRole("button", { name: /Sign In/i }).click();

    await page.waitForURL("**/admin/overview");
    await expect(page.getByText("Total Patients")).toBeVisible();
    await expect(page.getByText("Booking Lifecycle Breakdown")).toBeVisible();

    await page.getByRole("link", { name: "Bookings", exact: true }).click();
    await page.waitForURL("**/admin/bookings");
    await expect(
      page.getByText("Home Knee Mobility Session").first()
    ).toBeVisible();
  });
});
