<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import type { IconName } from '@/types/Ui'

const features: Array<{ title: string; description: string; icon: IconName }> = [
    { title: 'Planeje projetos', description: 'Defina o escopo, o período e o status de cada entrega.', icon: 'projects' },
    { title: 'Distribua atividades', description: 'Organize a equipe e defina responsáveis, prioridades e prazos.', icon: 'team' },
    { title: 'Acompanhe o progresso', description: 'Identifique pendências e atrasos no dashboard e acompanhe as tarefas no Kanban.', icon: 'dashboard' },
]
</script>

<template>
    <div class="public-home">
        <header class="public-header">
            <div class="public-container public-nav">
                <RouterLink :to="{ name: 'home' }" aria-label="Gestor Tech — página inicial">
                    <img src="/Logo%20Gestor%20Tech%20com%20Foguete%20Branco.png" alt="Gestor Tech" width="152">
                </RouterLink>
                <nav class="public-actions" aria-label="Acesso à plataforma">
                    <RouterLink class="public-login" :to="{ name: 'login' }">Entrar</RouterLink>
                </nav>
            </div>
        </header>
        <main class="public-container public-content">
            <section class="public-intro" aria-labelledby="home-title">
                <h1 id="home-title">Organize projetos e atividades em um só lugar</h1>
                <p>O Gestor Tech ajuda pequenas equipes de desenvolvimento de software a dividir responsabilidades, acompanhar prazos e entender o que falta para concluir cada entrega.</p>
                <div class="public-actions">
                    <RouterLink class="public-primary" :to="{ name: 'register' }">
                        Criar conta <AppIcon name="arrow-right" :size="17" />
                    </RouterLink>
                </div>
            </section>
            <section aria-labelledby="features-title">
                <h2 id="features-title">O que você pode fazer</h2>
                <div class="public-features">
                    <BaseCard v-for="feature in features" :key="feature.title" class="public-feature">
                        <AppIcon :name="feature.icon" :size="23" />
                        <h3>{{ feature.title }}</h3>
                        <p>{{ feature.description }}</p>
                    </BaseCard>
                </div>
            </section>
        </main>
    </div>
</template>

<style scoped>
.public-home { min-height: 100vh; background: var(--color-background); }
.public-container { width: min(100% - 2rem, 68rem); margin-inline: auto; }
.public-header { background: var(--color-sidebar); }
.public-nav { display: flex; min-height: 74px; align-items: center; justify-content: space-between; gap: var(--space-4); }
.public-nav img { display: block; height: auto; }
.public-content { display: grid; gap: clamp(32px, 6vw, 72px); padding-block: clamp(28px, 6vw, 64px); }
.public-intro { display: grid; justify-items: start; gap: var(--space-5); padding: clamp(24px, 6vw, 64px); border-radius: var(--radius-xl); background: linear-gradient(135deg, var(--color-sidebar), #223d83 65%, var(--color-primary)); color: var(--color-white); }
.public-intro h1 { max-width: 19ch; color: inherit; font-size: clamp(2rem, 5vw, 3.65rem); line-height: 1.12; }
.public-intro p { max-width: 58ch; color: #e4ebff; }
.public-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }
.public-login, .public-primary { display: inline-flex; min-height: 42px; align-items: center; gap: var(--space-2); padding: 8px 16px; border-radius: var(--radius-md); font-weight: var(--font-weight-semibold); }
.public-login { color: var(--color-white); border: 1px solid #8ea0d1; }
.public-primary { background: var(--color-white); color: var(--color-primary); }
.public-login:hover, .public-primary:hover { box-shadow: 0 0 0 2px #8ea0d1; }
.public-features { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); margin-top: var(--space-4); }
.public-feature { display: grid; align-content: start; gap: var(--space-2); }
.public-feature > svg { color: var(--color-primary); }
.public-feature h3 { font-size: 1.1rem; }
.public-feature p { color: var(--color-text-secondary); }
@media (max-width: 680px) { .public-features { grid-template-columns: 1fr; } }
</style>
