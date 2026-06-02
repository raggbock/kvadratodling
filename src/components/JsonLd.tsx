// Inline JSON-LD via dangerouslySetInnerHTML — Next.js' recommended pattern
// for structured data because <script type="application/ld+json"> must keep
// its raw JSON contents without React-style escaping.

interface Props {
  data: Record<string, unknown> | Record<string, unknown>[];
}

export function JsonLd({ data }: Props) {
  return (
    <script
      type="application/ld+json"
      // Escape `<` so a `</script>` inside any string value can't break out of
      // the script tag (XSS-safe even if user-controlled data is ever passed in).
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
