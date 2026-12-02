import { Column, Entity, Index, PrimaryColumn } from 'typeorm'

@Entity({ name: 'revoked_tokens' })
export class RevokedToken {
    @PrimaryColumn({ type: 'varchar', length: 64 })
    digest!: string

    @Index()
    @Column({ type: 'integer' })
    expiresAt!: number
}
