package talflix.activity.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import talflix.activity.domain.MapDownload;

public interface MapDownloadRepository extends JpaRepository<MapDownload, Long> {
}
