// Shows what somebody typed, with web addresses turned into links. The text is
// never treated as HTML.
export function LinkedText({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s<>"]+)/gi).map((part, index) => {
    if (index % 2 === 0) return part;
    // A full stop or bracket after an address belongs to the sentence.
    const link = part.replace(/[.,;:!?)\]]+$/, "");
    return (
      <span key={index}>
        <a href={link} target="_blank" rel="noopener noreferrer">
          {link}
        </a>
        {part.slice(link.length)}
      </span>
    );
  });
}
