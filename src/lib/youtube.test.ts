import { describe, expect, it } from "vitest";
import { youtubeEmbedUrl } from "./youtube";

describe("youtubeEmbedUrl", () => {
  const embed = "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ";

  it("menormalkan format watch, youtu.be, embed, shorts, dan ID polos", () => {
    expect(youtubeEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(embed);
    expect(youtubeEmbedUrl("https://youtu.be/dQw4w9WgXcQ?t=30")).toBe(embed);
    expect(youtubeEmbedUrl("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe(embed);
    expect(youtubeEmbedUrl("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe(embed);
    expect(youtubeEmbedUrl("dQw4w9WgXcQ")).toBe(embed);
  });

  it("menolak ID yang bukan 11 karakter atau URL lain", () => {
    expect(youtubeEmbedUrl("https://www.youtube.com/watch?v=pendek")).toBeNull();
    expect(youtubeEmbedUrl("https://vimeo.com/12345678")).toBeNull();
    expect(youtubeEmbedUrl("")).toBeNull();
  });
});
