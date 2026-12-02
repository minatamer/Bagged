# BAG-170 · Add the first Home hero image through Ask Bagged

During the fresh retest in [BAG-165](BAG-165-qa-scratch-to-bakery-with-assistant.md), Codex found both editable Home paragraphs and the uploaded photo. The WordPress catalog omitted the empty hero Image block created by the Home pattern, so the combined review correctly made no changes.

Recognize the Home pattern's exact empty figure as an editable image placeholder. Label the field as part of the hero and keep the existing Media Library, capability, bound-field and review checks. Retest the original combined request against a copy with the old placeholder and confirm the saved photo and copy in Preview.

**Verified** The original request returned all three intended edits after restoring Northstar under the rebuilt package. The selected image decoded in the customer draft preview and the new intro appeared. The independent Scratch image-replacement regression passed using the shipped Home pattern.
