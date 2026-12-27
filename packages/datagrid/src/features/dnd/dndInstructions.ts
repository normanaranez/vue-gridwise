import { onMounted, useId, watch } from 'vue';

/**
 * dnd-kit writes its screen-reader instructions into the page once. This keeps them in the grid's language when the
 * `locale` prop changes. Pass the returned options to `Accessibility.configure`.
 */
export function useDndInstructions(text: () => string) {
  const id = useId();
  onMounted(() => {
    watch(text, (next) => {
      const element = document.getElementById(`dnd-kit-description-${id}`);
      if (element) element.textContent = next;
    });
  });
  return {
    id,
    screenReaderInstructions: {
      get draggable() {
        return text();
      },
    },
  };
}
