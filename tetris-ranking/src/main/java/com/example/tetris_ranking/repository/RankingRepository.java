package com.example.tetris_ranking.repository;

import com.example.tetris_ranking.model.RankingEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RankingRepository extends JpaRepository<RankingEntry, Long> {

        // historic best: highest lines, then highest level, newest first
        List<RankingEntry> findTop50ByOrderByLinesDescLevelDescCreatedAtDesc();
}
