package com.example.tetris_ranking.controller;

import com.example.tetris_ranking.model.RankingEntry;
import com.example.tetris_ranking.service.RankingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/ranking")
@CrossOrigin(origins = "${app.cors.allowed-origin}")
public class RankingController {

        private final RankingService service;

        public RankingController(RankingService service) {
                this.service = service;
        }

        // DTO for incoming POST body
        public static class RankingRequest {
                public String name;
                public int level;
                public int lines;
        }

        @PostMapping
        public ResponseEntity<RankingEntry> addEntry(@RequestBody RankingRequest request) {
                if (request.name == null || request.name.isBlank()) {
                        return ResponseEntity.badRequest().build();
                }
                RankingEntry saved = service.save(request.name.trim(), request.level, request.lines);
                return ResponseEntity.ok(saved);
        }

        @GetMapping
        public List<RankingEntry> getRanking() {
                return service.getTopRanking();
        }
}
