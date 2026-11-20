package talflix.search.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import talflix.common.text.SearchTextNormalizer;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.escapemap.service.SimpleMapInfoMapper;
import talflix.search.domain.SearchOrigin;
import talflix.search.domain.SimpleCreatorInfo;
import talflix.search.dto.SearchCategoryRequest;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SearchService {

    private static final int DEFAULT_PAGE_SIZE = 20;
    private static final int MAX_PAGE_SIZE = 20;

    private final EscapeMapRepository escapeMapRepository;
    private final SimpleMapInfoMapper simpleMapInfoMapper;
    private final SimpleCreatorInfoMapper simpleCreatorInfoMapper;

    public Page<SimpleMapInfo> searchName(
            String name,
            Pageable pageable
    ) {

        String normalizedName = normalizeName(name);
        Pageable limitedPageable = limit(pageable, Sort.unsorted());

        if (normalizedName.isEmpty()) {
            return Page.empty(limitedPageable);
        }

        return toSimpleMapInfoPage(
                escapeMapRepository.searchByMapName(normalizedName, limitedPageable),
                limitedPageable
        );
    }


    public Page<SimpleCreatorInfo> searchCreator(
            String creator,
            Pageable pageable
    ) {
        String normalizedName = normalizeName(creator);
        Pageable limitedPageable = limit(pageable, Sort.unsorted());

        if (normalizedName.isEmpty()) {
            return Page.empty(limitedPageable);
        }

        return toSimpleCreatorInfoPage(
                escapeMapRepository.searchDistinctCreatorNames(normalizedName, limitedPageable),
                limitedPageable
        );
    }

    public Page<SimpleMapInfo> searchCategory(
            SearchCategoryRequest request,
            Pageable pageable
    ) {
        Pageable limitedPageable = limit(
                pageable,
                Sort.by(Sort.Order.asc("title"), Sort.Order.asc("id"))
        );

        if (request == null || request.hasNoCondition()) {
            return Page.empty(limitedPageable);
        }

        Specification<EscapeMap> specification = categorySpecification(request);

        return toSimpleMapInfoPage(
                escapeMapRepository.findAll(specification, limitedPageable),
                limitedPageable
        );
    }

    private Page<SimpleMapInfo> toSimpleMapInfoPage(Page<EscapeMap> page, Pageable pageable) {
        List<SimpleMapInfo> content = page.getContent().stream()
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new PageImpl<>(content, pageable, page.getTotalElements());
    }

    private Page<SimpleCreatorInfo> toSimpleCreatorInfoPage(Page<String> page, Pageable pageable) {
        List<SimpleCreatorInfo> content = page.getContent().stream()
                .map(simpleCreatorInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new PageImpl<>(content, pageable, page.getTotalElements());
    }

    private Specification<EscapeMap> categorySpecification(SearchCategoryRequest request) {
        return (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (request.quality() != null) {
                predicates.add(criteriaBuilder.equal(root.get("quality"), request.quality()));
            }
            if (request.difficulty() != null) {
                predicates.add(criteriaBuilder.equal(root.get("difficulty"), request.difficulty()));
            }
            if (request.playtime() != null) {
                predicates.add(criteriaBuilder.equal(root.get("playtime"), request.playtime()));
            }
            if (request.origin() == SearchOrigin.DOMESTIC) {
                predicates.add(criteriaBuilder.equal(root.get("language"), Language.KOREA));
            } else if (request.origin() == SearchOrigin.FOREIGN) {
                predicates.add(criteriaBuilder.notEqual(root.get("language"), Language.KOREA));
            }
            for (var genre : request.genres()) {
                predicates.add(criteriaBuilder.isMember(genre, root.get("genres")));
            }

            return criteriaBuilder.and(predicates.toArray(Predicate[]::new));
        };
    }

    private String normalizeName(String name) {
        return SearchTextNormalizer.normalize(name);
    }

    private Pageable limit(Pageable pageable, Sort defaultSort) {
        if (pageable == null || pageable.isUnpaged()) {
            return PageRequest.of(0, DEFAULT_PAGE_SIZE, defaultSort);
        }

        int page = Math.max(pageable.getPageNumber(), 0);
        int size = Math.min(Math.max(pageable.getPageSize(), 1), MAX_PAGE_SIZE);
        Sort sort = defaultSort.isSorted() ? defaultSort : pageable.getSort();
        return PageRequest.of(page, size, sort);
    }
}
