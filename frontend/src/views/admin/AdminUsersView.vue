<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppDataTable from '@/components/ui/AppDataTable.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingSkeleton from '@/components/ui/LoadingSkeleton.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import { listUsers } from '@/services/auth'
import { getErrorMessage } from '@/services/errors'
import type { User } from '@/types/Auth'

const users = ref<User[]>([])
const isLoading = ref(true)
const errorMessage = ref('')

onMounted(async () => {
    try {
        users.value = await listUsers()
    } catch (error) {
        errorMessage.value = getErrorMessage(error, 'Não foi possível consultar os usuários.')
    } finally {
        isLoading.value = false
    }
})
</script>

<template>
    <section class="page-stack">
        <PageHeader eyebrow="Administração" title="Usuários" description="Consulte contas cadastradas e identifique e-mails para organizar as equipes." />
        <LoadingSkeleton v-if="isLoading" variant="table" />
        <div v-else-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</div>
        <AppDataTable v-else label="Contas cadastradas" :empty="!users.length">
            <thead><tr><th scope="col">Nome</th><th scope="col">E-mail</th><th scope="col">Papel global</th></tr></thead>
            <tbody>
                <tr v-for="user in users" :key="user.id">
                    <td>{{ user.nome }}</td>
                    <td>{{ user.email }}</td>
                    <td>{{ user.role === 'ADMIN' ? 'Administrador' : 'Usuário' }}</td>
                </tr>
            </tbody>
            <template #empty><EmptyState compact icon="team" title="Nenhuma conta encontrada" description="As contas cadastradas aparecerão aqui." /></template>
        </AppDataTable>
    </section>
</template>
