<template>
  <section>
    <header class="mb-6 flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink py-4">
      <nav class="flex items-center gap-5 text-sm">
        <NuxtLink to="/" class="border-b-[3px] border-transparent pb-1 text-muted no-underline"
          exact-active-class="!border-accent font-bold !text-ink">Home</NuxtLink>
        <NuxtLink to="/about" class="border-b-[3px] border-transparent pb-1 text-muted no-underline"
          exact-active-class="!border-accent font-bold !text-ink">About</NuxtLink>
      </nav>
    </header>
  </section>
</template>