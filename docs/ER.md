# ER Diagram (Phase 1)

```mermaid
erDiagram
  users ||--o{ user_roles : has
  roles ||--o{ user_roles : assigned
  roles ||--o{ role_permissions : has
  permissions ||--o{ role_permissions : granted
  users ||--o{ tenant_members : belongs
  tenants ||--o{ tenant_members : has
  tenants ||--o| doctors : owns
  users ||--o| doctors : profile
  specialties ||--o{ doctors : categorizes
  doctors ||--o{ doctor_verifications : tracked
  users ||--o{ refresh_tokens : owns
  users ||--o{ audit_logs : performs

  users {
    uuid id PK
    string email UK
    string passwordHash
    string fullName
    boolean isActive
    timestamptz deletedAt
  }

  roles {
    uuid id PK
    string code UK
    string name
  }

  permissions {
    uuid id PK
    string code UK
    string name
  }

  tenants {
    uuid id PK
    string name
    string slug UK
    string status
    timestamptz deletedAt
  }

  doctors {
    uuid id PK
    uuid userId FK
    uuid tenantId FK
    uuid specialtyId FK
    string verificationStatus
    timestamptz deletedAt
  }

  specialties {
    uuid id PK
    string slug UK
    string name
    boolean isActive
  }
```
