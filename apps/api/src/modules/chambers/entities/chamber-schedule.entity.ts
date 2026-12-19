import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Chamber } from './chamber.entity';

@Entity('chamber_schedules')
export class ChamberSchedule {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'chamber_id', type: 'uuid' })
  chamberId!: string;

  @Column({ name: 'day_of_week', type: 'smallint' })
  dayOfWeek!: number;

  @Column({ name: 'open_time', type: 'time' })
  openTime!: string;

  @Column({ name: 'close_time', type: 'time' })
  closeTime!: string;

  @Column({ name: 'is_closed', type: 'boolean', default: false })
  isClosed!: boolean;

  @ManyToOne(() => Chamber, (chamber) => chamber.schedules, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'chamber_id' })
  chamber!: Chamber;
}
