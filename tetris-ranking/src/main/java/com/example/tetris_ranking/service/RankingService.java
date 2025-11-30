package com.example.tetris_ranking.service;

import com.example.tetris_ranking.model.RankingEntry;
import com.example.tetris_ranking.repository.RankingRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RankingService {

        private final RankingRepository repository;

        public RankingService(RankingRepository repository) {
                this.repository = repository;
        }

        public RankingEntry save(String name, int level, int lines) {
                RankingEntry entry = new RankingEntry(name, level, lines);
                return repository.save(entry);
        }

        public List<RankingEntry> getTopRanking() {
                return repository.findTop50ByOrderByLinesDescLevelDescCreatedAtDesc();
        }
}
