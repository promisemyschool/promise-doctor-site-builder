import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TenantMember } from '../modules/tenants/entities/tenant-member.entity';
import { Doctor } from '../modules/doctors/entities/doctor.entity';
import { TenantContextService } from './services/tenant-context.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([TenantMember, Doctor])],
  providers: [TenantContextService],
  exports: [TenantContextService, TypeOrmModule],
})
export class CommonModule {}
