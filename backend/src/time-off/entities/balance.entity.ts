import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('balances')
export class Balance {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  employeeId: string;

  @Column()
  locationId: string;

  @Column({ type: 'int', default: 0 })
  balance: number;

  // Real world we'd use composite keys, but for sqlite ease:
  @Column({ nullable: true })
  name: string;
}
