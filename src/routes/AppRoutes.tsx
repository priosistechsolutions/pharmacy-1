import { Navigate, Route, Routes } from "react-router-dom";
import { useTenant } from "@/hooks/useTenant";
import { useAuth } from "@/hooks/useAuth";
import { canAccessHospitalPricingModule } from "@/lib/rbac";
import { DashboardLoadingSkeleton } from "@/components/common/States";
import { ModulePendingNotice } from "@/components/common/ModulePendingNotice";
import { PublicPlatformLayout } from "@/layouts/PublicPlatformLayout";
import { AuthLayout } from "@/layouts/AuthLayout";
import { AdminLayout } from "@/layouts/AdminLayout";
import { OwnerLayout } from "@/layouts/OwnerLayout";
import { AuthGuard } from "@/modules/auth/AuthGuard";
import { AccessDeniedCard, RoleGuard } from "@/modules/auth/RoleGuard";
import { LoginPage } from "@/modules/auth/LoginPage";
import { ForgotPasswordPage } from "@/modules/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "@/modules/auth/ResetPasswordPage";
import { PlatformLandingPage } from "@/modules/dashboard/PlatformLandingPage";
import { MasterOverviewPage } from "@/modules/dashboard/MasterOverviewPage";
import { OwnerOverviewPage } from "@/modules/dashboard/OwnerOverviewPage";
import { TenantPublicPlaceholderPage } from "@/modules/dashboard/TenantPublicPlaceholderPage";
import { PharmaciesListPage } from "@/modules/pharmacies/PharmaciesListPage";
import { AddPharmacyPage } from "@/modules/pharmacies/AddPharmacyPage";
import { EditPharmacyPage } from "@/modules/pharmacies/EditPharmacyPage";
import { PharmacyDetailsPage } from "@/modules/pharmacies/PharmacyDetailsPage";
import { PharmacyProfilePage } from "@/modules/pharmacies/PharmacyProfilePage";
import { OrganizationsPage } from "@/modules/organizations/OrganizationsPage";
import { OrganizationDetailsPage } from "@/modules/organizations/OrganizationDetailsPage";
import { UsersRolesPage } from "@/modules/users/UsersRolesPage";
import { AuditLogsPage } from "@/modules/users/AuditLogsPage";
import { AccountSettingsPage } from "@/modules/users/AccountSettingsPage";

function HospitalPricingRouteGuard() {
  const { activePharmacyId, memberships } = useAuth();
  const activeMembership = memberships.find((m) => m.pharmacy_id === activePharmacyId) ?? memberships[0];
  const pharmacyType = activeMembership?.pharmacy?.pharmacy_type;

  if (!canAccessHospitalPricingModule(pharmacyType)) {
    return (
      <AccessDeniedCard
        message="Hospital PTR/PTC pricing disclosures apply only to Hospital Pharmacies and are disabled for Retail Pharmacies."
        fallbackPath="/portal"
      />
    );
  }

  return (
    <ModulePendingNotice
      title="Hospital Pricing Disclosure (PTR / PTC)"
      phase="Phase 5"
      description="Manage hospital pharmacy Price to Retailer (PTR) and Price to Consumer (PTC) disclosure records."
    />
  );
}

export function AppRoutes() {
  const tenantResolution = useTenant();

  if (tenantResolution.status === "loading") {
    return (
      <div className="mx-auto max-w-5xl p-8">
        <DashboardLoadingSkeleton />
      </div>
    );
  }

  // Custom pharmacy domain routing: never expose PRIOSIS platform or admin routes on tenant domains.
  if (tenantResolution.classification === "tenant") {
    return (
      <Routes>
        <Route path="*" element={<TenantPublicPlaceholderPage resolution={tenantResolution} />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<PublicPlatformLayout />}>
        <Route path="/" element={<PlatformLandingPage />} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route
        path="/admin"
        element={
          <AuthGuard>
            <RoleGuard allowedRoles={["super_admin"]}>
              <AdminLayout />
            </RoleGuard>
          </AuthGuard>
        }
      >
        <Route index element={<MasterOverviewPage />} />
        <Route path="pharmacies" element={<PharmaciesListPage />} />
        <Route path="pharmacies/new" element={<AddPharmacyPage />} />
        <Route path="pharmacies/:pharmacyId" element={<PharmacyDetailsPage />} />
        <Route path="pharmacies/:pharmacyId/edit" element={<EditPharmacyPage />} />
        <Route path="organizations" element={<OrganizationsPage />} />
        <Route path="organizations/:orgId" element={<OrganizationDetailsPage />} />
        <Route
          path="website-builder"
          element={
            <ModulePendingNotice
              title="Website Builder"
              phase="Phase 3"
              description="Configure structured page sections, branding presets, drafts, and publishing across pharmacies."
            />
          }
        />
        <Route
          path="domains"
          element={
            <ModulePendingNotice
              title="Domain Manager"
              phase="Phase 4"
              description="Associate custom domains, display DNS records, verify ownership, and provision Vercel SSL."
            />
          }
        />
        <Route
          path="google-search-console"
          element={
            <ModulePendingNotice
              title="Google Search Console"
              phase="Phase 6"
              description="Connect authorized Google Search Console properties, submit XML sitemaps, and inspect performance."
            />
          }
        />
        <Route
          path="google-business"
          element={
            <ModulePendingNotice
              title="Google Business Profile"
              phase="Phase 7"
              description="Connect authorized Google Business Profile locations and keep public pharmacy URLs synchronized."
            />
          }
        />
        <Route
          path="compliance"
          element={
            <ModulePendingNotice
              title="Compliance Manager"
              phase="Phase 5"
              description="Review FSDA licence, pharmacist, stock, and hospital PTR/PTC disclosure submissions."
            />
          }
        />
        <Route
          path="documents"
          element={
            <ModulePendingNotice
              title="Document Manager"
              phase="Phase 5"
              description="Inspect private uploaded regulatory documents via time-limited signed URLs."
            />
          }
        />
        <Route path="users" element={<UsersRolesPage />} />
        <Route
          path="analytics"
          element={
            <ModulePendingNotice
              title="Platform Analytics"
              phase="Phase 8"
              description="Aggregated operational telemetry backed strictly by verified database records."
            />
          }
        />
        <Route
          path="subscriptions"
          element={
            <ModulePendingNotice
              title="Subscription Management"
              phase="Phase 9"
              description="Manage Starter, Professional, and Enterprise plan assignments and renewal schedules."
            />
          }
        />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route
          path="settings"
          element={
            <ModulePendingNotice
              title="Platform Settings"
              phase="Phase 10"
              description="Platform governance, security configuration, and regulatory disclaimer defaults."
            />
          }
        />
      </Route>

      <Route
        path="/portal"
        element={
          <AuthGuard>
            <RoleGuard
              allowedRoles={["super_admin", "organization_admin", "pharmacy_admin", "pharmacy_staff"]}
              requirePharmacyMembership
            >
              <OwnerLayout />
            </RoleGuard>
          </AuthGuard>
        }
      >
        <Route index element={<OwnerOverviewPage />} />
        <Route path="profile" element={<PharmacyProfilePage />} />
        <Route path="branches" element={<OrganizationDetailsPage />} />
        <Route
          path="branding"
          element={
            <ModulePendingNotice
              title="Pharmacy Branding"
              phase="Phase 3"
              description="Customize logo, favicon, brand colors, typography, header, and footer."
            />
          }
        />
        <Route
          path="website-builder"
          element={
            <ModulePendingNotice
              title="Website Builder"
              phase="Phase 3"
              description="Enable, reorder, edit, preview, and publish structured pharmacy website sections."
            />
          }
        />
        <Route
          path="domain"
          element={
            <ModulePendingNotice
              title="Domain Status"
              phase="Phase 4"
              description="View DNS records, verification checks, and SSL certificate status."
            />
          }
        />
        <Route
          path="licences"
          element={
            <ModulePendingNotice
              title="Licence Details"
              phase="Phase 5"
              description="Maintain drug licence records and public disclosure settings."
            />
          }
        />
        <Route
          path="pharmacists"
          element={
            <ModulePendingNotice
              title="Pharmacist Details"
              phase="Phase 5"
              description="Manage registered pharmacist credentials and public visibility controls."
            />
          }
        />
        <Route
          path="compliance"
          element={
            <ModulePendingNotice
              title="Compliance Records"
              phase="Phase 5"
              description="Draft, submit, and track FSDA compliance disclosures and reminders."
            />
          }
        />
        <Route
          path="stock"
          element={
            <ModulePendingNotice
              title="Stock Disclosure"
              phase="Phase 5"
              description="Submit weekly stock update disclosures and maintain change history."
            />
          }
        />
        <Route path="hospital-pricing" element={<HospitalPricingRouteGuard />} />
        <Route
          path="documents"
          element={
            <ModulePendingNotice
              title="Document Upload"
              phase="Phase 5"
              description="Upload private supporting drug licence and pharmacist documents securely."
            />
          }
        />
        <Route
          path="preview"
          element={
            <ModulePendingNotice
              title="Website Preview"
              phase="Phase 3"
              description="Preview draft website sections before publication."
            />
          }
        />
        <Route
          path="publication"
          element={
            <ModulePendingNotice
              title="Website Publication Status"
              phase="Phase 3"
              description="Review draft vs published states and approval status."
            />
          }
        />
        <Route
          path="history"
          element={
            <ModulePendingNotice
              title="Update History"
              phase="Phase 5"
              description="Inspect chronological audit history for this pharmacy."
            />
          }
        />
        <Route path="settings" element={<AccountSettingsPage />} />
      </Route>

      <Route
        path="/unauthorized"
        element={
          <AccessDeniedCard
            message="Your account is not authorized for the requested area."
            fallbackPath="/"
          />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
