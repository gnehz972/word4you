import { useEffect, useMemo, useState } from "react";
import { chunkBySize, toFlashCardItem } from "../parser";
import type { FlashCardItem, FlashGroupSession, MdDefinition } from "../types";

const GROUP_SIZE = 10;

export function useFlashDeck(definitions: MdDefinition[]) {
  const cards = useMemo(
    () =>
      definitions
        .filter((definition) => !definition.text.includes(" + "))
        .map((definition) => toFlashCardItem(definition)),
    [definitions],
  );

  const groups = useMemo(() => chunkBySize(cards, GROUP_SIZE), [cards]);

  const [groupIndex, setGroupIndex] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<Set<string>>(new Set());
  const [unknownIds, setUnknownIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setGroupIndex(0);
    setCardIndex(0);
    setIsFlipped(false);
    setKnownIds(new Set());
    setUnknownIds(new Set());
  }, [definitions]);

  const currentGroup = useMemo(() => groups[groupIndex] ?? [], [groups, groupIndex]);
  const currentCard = useMemo(() => currentGroup[cardIndex] ?? null, [currentGroup, cardIndex]);
  const totalKnown = useMemo(
    () => cards.filter((card) => knownIds.has(card.id)).length,
    [cards, knownIds],
  );
  const totalUnknown = useMemo(
    () => cards.filter((card) => unknownIds.has(card.id)).length,
    [cards, unknownIds],
  );
  const allWordsKnown = cards.length > 0 && totalKnown === cards.length && totalUnknown === 0;

  const completed = useMemo(() => {
    if (!currentGroup.length) return false;
    return currentGroup.every((card) => knownIds.has(card.id) || unknownIds.has(card.id));
  }, [currentGroup, knownIds, unknownIds]);

  const markCard = (isKnown: boolean) => {
    if (!currentCard) return;
    const id = currentCard.id;
    setKnownIds((prev) => {
      const next = new Set(prev);
      if (isKnown) next.add(id);
      else next.delete(id);
      return next;
    });
    setUnknownIds((prev) => {
      const next = new Set(prev);
      if (!isKnown) next.add(id);
      else next.delete(id);
      return next;
    });

    setIsFlipped(false);
    setCardIndex((prevIndex) => {
      if (currentGroup.length <= 1) return 0;
      if (prevIndex + 1 < currentGroup.length) return prevIndex + 1;
      return prevIndex;
    });
  };

  const nextCard = () => {
    setCardIndex((prev) => Math.min(prev + 1, Math.max(0, currentGroup.length - 1)));
    setIsFlipped(false);
  };

  const prevCard = () => {
    setCardIndex((prev) => Math.max(prev - 1, 0));
    setIsFlipped(false);
  };

  const restartGroup = () => {
    const ids = new Set(currentGroup.map((card) => card.id));
    setKnownIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    setUnknownIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    setCardIndex(0);
    setIsFlipped(false);
  };

  const nextGroup = () => {
    if (!completed) return;
    setGroupIndex((prev) => Math.min(prev + 1, Math.max(0, groups.length - 1)));
    setCardIndex(0);
    setIsFlipped(false);
  };

  const session: FlashGroupSession = {
    groupIndex,
    groupCount: groups.length,
    groupSize: currentGroup.length,
    cardIndex,
    knownCount: currentGroup.filter((card) => knownIds.has(card.id)).length,
    unknownCount: currentGroup.filter((card) => unknownIds.has(card.id)).length,
    unknownWords: currentGroup
      .filter((card) => unknownIds.has(card.id))
      .map((card) => card.text)
      .filter((value) => value.trim().length > 0),
    totalCards: cards.length,
    totalKnown,
    totalUnknown,
    allWordsKnown,
    completed,
  };

  return {
    cards,
    groups,
    currentGroup,
    currentCard: currentCard as FlashCardItem | null,
    isFlipped,
    setIsFlipped,
    session,
    canGoPrevGroup: groupIndex > 0,
    canGoNextGroup: groupIndex < groups.length - 1 && completed,
    setGroupIndex: (index: number) => {
      const clamped = Math.max(0, Math.min(index, Math.max(0, groups.length - 1)));
      setGroupIndex(clamped);
      setCardIndex(0);
      setIsFlipped(false);
    },
    nextGroup,
    nextCard,
    prevCard,
    markKnown: () => markCard(true),
    markUnknown: () => markCard(false),
    restartGroup,
  };
}
