import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "@/routes/AppRoutes";
import { AuthContext, type AuthContextValue } from "@/modules/auth/auth-context";
import { TenantContext, type TenantContextValue } from "@/contexts/tenant-context";
import type { Profile } from "@/types/database";
import type { PharmacyAssignment } from "@/types/auth";

const defaultAuth: AuthContextValue = {
  isLoading: false,
  isConfigured: true,
  isAuthenticated: false,
  userId: null,
  email: null,
  profile: null,
  memberships: [],
  activePharmacyId: null,
  error: null,
  refreshAuth: vi.fn(),
  setActivePharmacyId: vi.fn(),
};

const platformTenant: TenantContextValue = {
  status: "platform",
  hostname: "priosis.online",
  classification: "platform",
  tenant: null,
  source: "hostname_classifier",
  errorMessage: null,
  refreshTenant: vi.fn(),
};

function renderWithContexts(
  initialRoute: string,
  authOverrides: Partial<AuthContextValue> = {},
  tenantOverrides: Partial<TenantContextValue> = {}
) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <TenantContext.Provider value={{ ...platformTenant, ...tenantOverrides }}>
        <AuthContext.Provider value={{ ...defaultAuth, ...authOverrides }}>
          <AppRoutes />
        </AuthContext.Provider>
      </TenantContext.Provider>
    </MemoryRouter>
  );
}

const ownerProfile: Profile = {
  id: "owner-1",
  email: "owner@citypharmacy.in",
  full_name: "City Pharmacy Owner",
  phone: null,
  avatar_url: null,
  role: "pharmacy_admin",
  organization_id: null,
  is_active: true,
  last_sign_in_at: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

const retailMembership: PharmacyAssignment = {
  id: "m-retail",
  pharmacy_id: "p-retail",
  user_id: "owner-1",
  role: "pharmacy_admin",
  is_primary_owner: true,
  is_active: true,
  assigned_by: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  pharmacy: {
    id: "p-retail",
    pharmacy_code: "PRX-RET00001",
    pharmacy_name: "City Medical Store",
    pharmacy_type: "retail",
    slug: "city-medical-store",
    website_status: "active",
    organization_id: null,
  },
};

describe("Auth Guards, Role Guards, and Multi-Tenant Routing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects unauthenticated users away from /admin to /login", () => {
    renderWithContexts("/admin");
    expect(screen.getByText(/Sign in to PRIOSIS PHARMA/i)).toBeInTheDocument();
  });

  it("denies Master Admin (/admin) access to pharmacy_admin accounts", () => {
    renderWithContexts("/admin", {
      isAuthenticated: true,
      userId: ownerProfile.id,
      email: ownerProfile.email,
      profile: ownerProfile,
      memberships: [retailMembership],
      activePharmacyId: "p-retail",
    });

    expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
    expect(
      screen.getByText(/do not have server-verified authorization/i)
    ).toBeInTheDocument();
  });

  it("blocks Retail Pharmacies from accessing Hospital Pricing Disclosure (/portal/hospital-pricing)", () => {
    renderWithContexts("/portal/hospital-pricing", {
      isAuthenticated: true,
      userId: ownerProfile.id,
      email: ownerProfile.email,
      profile: ownerProfile,
      memberships: [retailMembership],
      activePharmacyId: "p-retail",
    });

    expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
    expect(screen.getByText(/apply only to Hospital Pharmacies/i)).toBeInTheDocument();
    expect(screen.queryByText(/Hospital Pricing Disclosure/i)).not.toBeInTheDocument();
  });

  it("allows Hospital Pharmacies to access Hospital Pricing Disclosure", () => {
    const hospitalMembership: PharmacyAssignment = {
      ...retailMembership,
      pharmacy_id: "p-hosp",
      pharmacy: {
        id: "p-hosp",
        pharmacy_code: "PRX-HSP00001",
        pharmacy_name: "Apex Hospital Pharmacy",
        pharmacy_type: "hospital",
        slug: "apex-hospital-pharmacy",
        website_status: "active",
        organization_id: null,
      },
    };

    renderWithContexts("/portal/hospital-pricing", {
      isAuthenticated: true,
      userId: ownerProfile.id,
      email: ownerProfile.email,
      profile: ownerProfile,
      memberships: [hospitalMembership],
      activePharmacyId: "p-hosp",
    });

    expect(
      screen.getByRole("heading", { level: 1, name: /Hospital Pricing Disclosure/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Hospital Pricing Disclosure/i })).toBeInTheDocument();
  });

  it("hides Hospital Pricing Disclosure nav link for Retail Pharmacies", () => {
    renderWithContexts("/portal", {
      isAuthenticated: true,
      userId: ownerProfile.id,
      email: ownerProfile.email,
      profile: ownerProfile,
      memberships: [retailMembership],
      activePharmacyId: "p-retail",
    });

    expect(
      screen.queryByRole("link", { name: /Hospital Pricing Disclosure/i })
    ).not.toBeInTheDocument();
  });

  it("grants Master Admin access to /admin exclusively for active super_admin", () => {
    const superAdminProfile: Profile = {
      ...ownerProfile,
      id: "super-1",
      email: "master@priosis.online",
      full_name: "Platform Owner",
      role: "super_admin",
    };

    renderWithContexts("/admin", {
      isAuthenticated: true,
      userId: superAdminProfile.id,
      email: superAdminProfile.email,
      profile: superAdminProfile,
      memberships: [],
      activePharmacyId: null,
    });

    expect(
      screen.getByRole("heading", { level: 1, name: /Master Admin Overview/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Domain Manager/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Compliance Manager/i })).toBeInTheDocument();
  });

  it("serves independently branded pharmacy storefront on custom domain without PRIOSIS branding", () => {
    renderWithContexts(
      "/admin",
      {},
      {
        status: "tenant_active",
        hostname: "citypharmacy.in",
        classification: "tenant",
        source: "server_api",
        tenant: {
          pharmacy_id: "p-retail",
          slug: "city-pharmacy",
          pharmacy_name: "City Pharmacy",
          pharmacy_type: "retail",
          organization_name: "City Healthcare Pvt Ltd",
          primary_domain: "citypharmacy.in",
          design_preset: "clinical-modern",
          business_name: "City Pharmacy & Wellness",
          logo_url: null,
          favicon_url: null,
          primary_color: "#0F4C5C",
          secondary_color: "#14B8A6",
          seo_title: "City Pharmacy",
          meta_description: null,
          og_image_url: null,
          robots_directive: "index,follow",
          platform_verification_status: "platform_verified",
          regulatory_disclaimer: "Official licensing rests with state authorities.",
        },
      }
    );

    expect(
      screen.getByRole("heading", { level: 1, name: /City Pharmacy & Wellness/i })
    ).toBeInTheDocument();
    expect(screen.queryByText(/Master Admin/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/PRIOSIS PHARMA/i)).not.toBeInTheDocument();
  });
});
