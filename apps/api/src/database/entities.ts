import { User } from '../modules/users/entities/user.entity';
import { Role } from '../modules/roles/entities/role.entity';
import { UserRole } from '../modules/roles/entities/user-role.entity';
import { Permission } from '../modules/permissions/entities/permission.entity';
import { RolePermission } from '../modules/permissions/entities/role-permission.entity';
import { Tenant } from '../modules/tenants/entities/tenant.entity';
import { TenantMember } from '../modules/tenants/entities/tenant-member.entity';
import { Specialty } from '../modules/specialties/entities/specialty.entity';
import { Doctor } from '../modules/doctors/entities/doctor.entity';
import { DoctorVerification } from '../modules/doctors/entities/doctor-verification.entity';
import { RefreshToken } from '../modules/auth/entities/refresh-token.entity';
import { AuthToken } from '../modules/auth/entities/auth-token.entity';
import { OtpCode } from '../modules/auth/entities/otp-code.entity';
import { AuditLog } from '../modules/audit/entities/audit-log.entity';
import { Template } from '../modules/templates/entities/template.entity';
import { Website } from '../modules/websites/entities/website.entity';
import { WebsiteDomain } from '../modules/websites/entities/website-domain.entity';
import { WebsitePage } from '../modules/websites/entities/website-page.entity';
import { WebsiteSection } from '../modules/websites/entities/website-section.entity';
import { WebsiteNavigation } from '../modules/websites/entities/website-navigation.entity';
import { WebsiteRevision } from '../modules/websites/entities/website-revision.entity';
import { WebsiteSettings } from '../modules/websites/entities/website-settings.entity';
import { MediaAsset } from '../modules/media/entities/media-asset.entity';
import { DoctorService } from '../modules/doctor-services/entities/doctor-service.entity';
import { Chamber } from '../modules/chambers/entities/chamber.entity';
import { ChamberSchedule } from '../modules/chambers/entities/chamber-schedule.entity';
import { Testimonial } from '../modules/testimonials/entities/testimonial.entity';
import { Appointment } from '../modules/appointments/entities/appointment.entity';
import { AppointmentStatusHistory } from '../modules/appointments/entities/appointment-status-history.entity';
import { BlogCategory } from '../modules/blog/entities/blog-category.entity';
import { BlogPost } from '../modules/blog/entities/blog-post.entity';
import { SubscriptionPlan } from '../modules/billing/entities/subscription-plan.entity';
import { Subscription } from '../modules/billing/entities/subscription.entity';
import { Payment } from '../modules/billing/entities/payment.entity';
import { Invoice } from '../modules/billing/entities/invoice.entity';
import { Coupon } from '../modules/billing/entities/coupon.entity';
import { ServiceOffering } from '../modules/billing/entities/service-offering.entity';
import { WebsiteAnalyticsDaily } from '../modules/analytics/entities/website-analytics-daily.entity';
import { WebsiteAnalyticsCredential } from '../modules/analytics/entities/website-analytics-credential.entity';
import { Inquiry } from '../modules/inquiries/entities/inquiry.entity';

export const entities = [
  User,
  Role,
  UserRole,
  Permission,
  RolePermission,
  Tenant,
  TenantMember,
  Specialty,
  Doctor,
  DoctorVerification,
  RefreshToken,
  AuthToken,
  OtpCode,
  AuditLog,
  Template,
  Website,
  WebsiteDomain,
  WebsitePage,
  WebsiteSection,
  WebsiteNavigation,
  WebsiteRevision,
  WebsiteSettings,
  MediaAsset,
  DoctorService,
  Chamber,
  ChamberSchedule,
  Testimonial,
  Appointment,
  AppointmentStatusHistory,
  BlogCategory,
  BlogPost,
  SubscriptionPlan,
  Subscription,
  Payment,
  Invoice,
  Coupon,
  ServiceOffering,
  WebsiteAnalyticsDaily,
  WebsiteAnalyticsCredential,
  Inquiry,
];

export {
  User,
  Role,
  UserRole,
  Permission,
  RolePermission,
  Tenant,
  TenantMember,
  Specialty,
  Doctor,
  DoctorVerification,
  RefreshToken,
  AuthToken,
  OtpCode,
  AuditLog,
  Template,
  Website,
  WebsiteDomain,
  WebsitePage,
  WebsiteSection,
  WebsiteNavigation,
  WebsiteRevision,
  WebsiteSettings,
  MediaAsset,
  DoctorService,
  Chamber,
  ChamberSchedule,
  Testimonial,
  Appointment,
  AppointmentStatusHistory,
  BlogCategory,
  BlogPost,
  SubscriptionPlan,
  Subscription,
  Payment,
  Invoice,
  Coupon,
  ServiceOffering,
  WebsiteAnalyticsDaily,
  WebsiteAnalyticsCredential,
  Inquiry,
};
