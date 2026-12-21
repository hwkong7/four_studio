package kr.ac.kumoh.s20230625.four_studio.config

import kr.ac.kumoh.s20230625.four_studio.domain.Frame
import kr.ac.kumoh.s20230625.four_studio.domain.FrameCollection
import kr.ac.kumoh.s20230625.four_studio.repository.CollectionRepository
import kr.ac.kumoh.s20230625.four_studio.repository.FrameRepository
import org.springframework.boot.CommandLineRunner
import org.springframework.context.annotation.Profile
import org.springframework.stereotype.Component
import java.time.OffsetDateTime

// 로컬 실행(memory, h2 프로필)용 기본 데이터. 컬렉션이 비어 있을 때만 넣는다.
// 배포 환경(supabase)에서는 실행되지 않는다.
@Component
@Profile("memory", "h2")
class DataInitializer(
    private val collectionRepository: CollectionRepository,
    private val frameRepository: FrameRepository
) : CommandLineRunner {

    override fun run(vararg args: String) {
        if (collectionRepository.findAll().isNotEmpty()) {
            return
        }

        // 1. 기본(Basic) 컬렉션: 무료
        val basic = collectionRepository.save(
            FrameCollection(
                name = "Basic",
                description = "언제나 부담 없이 사용할 수 있는 기본 프레임 컬렉션",
                price = 0
            )
        )

        saveFrame(basic, "Pure White",
            "깔끔하고 심플한 기본 흰색 프레임", "#FFFFFF", 1)

        saveFrame(basic, "Classic Black",
            "세련되고 클래식한 기본 검정색 프레임", "#202020", 2)

        saveFrame(basic, "Soft Ivory",
            "따뜻하고 부드러운 아이보리 프레임", "#EDE4D5", 3)

        saveFrame(basic, "Milk Pink",
            "우유빛이 감도는 사랑스러운 분홍색 프레임", "#F3D5DF", 4)


        // 2. 무드(Mood) 컬렉션: 무료
        val mood = collectionRepository.save(
            FrameCollection(
                name = "Mood",
                description = "특별한 분위기와 감성을 담은 프레임 컬렉션",
                price = 0
            )
        )

        saveFrame(mood, "Film Archive",
            "아날로그 필름 사진의 감성을 담은 프레임", "#282522", 1)

        saveFrame(mood, "Blue Hour",
            "해가 저문 뒤 푸른 하늘을 담은 프레임", "#8EA6BE", 2)

        saveFrame(mood, "Vintage Letter",
            "오래된 편지처럼 따뜻한 빈티지 프레임", "#D8C5A8", 3)

        saveFrame(mood, "Lace Ribbon",
            "레이스와 리본으로 꾸민 로맨틱한 프레임", "#EBC9D4", 4)


        // 3. 패턴(Pattern) 컬렉션: 무료
        val pattern = collectionRepository.save(
            FrameCollection(
                name = "Pattern",
                description = "귀엽고 개성 있는 패턴으로 꾸민 프레임 컬렉션",
                price = 0
            )
        )

        saveFrame(pattern, "Gingham",
            "분홍색 깅엄 체크 패턴 프레임", "#E8B8C3", 1)

        saveFrame(pattern, "Polka Dot",
            "귀여운 도트 무늬 프레임", "#F3E5D4", 2)

        saveFrame(pattern, "Cherry Pop",
            "상큼한 체리 패턴 프레임", "#F9E6E3", 3)

        saveFrame(pattern, "Teddy Club",
            "포근한 곰인형을 테마로 한 프레임", "#D7B99E", 4)


        // 4. 크리스마스 컬렉션: 유료 시즌 컬렉션
        val christmas = collectionRepository.save(
            FrameCollection(
                name = "Christmas",
                description = "크리스마스의 설렘과 추억을 담은 시즌 한정 컬렉션",
                price = 1000,
                availableFrom = OffsetDateTime.parse(
                    "2026-12-01T00:00:00+09:00"
                ),
                availableUntil = OffsetDateTime.parse(
                    "2026-12-31T23:59:59+09:00"
                )
            )
        )

        saveFrame(christmas, "Snowy Day",
            "하얀 눈이 내리는 겨울날의 프레임", "#C8DBE8", 1)

        saveFrame(christmas, "Christmas Tree",
            "크리스마스 트리의 초록빛을 담은 프레임", "#285B46", 2)

        saveFrame(christmas, "Santa's Gift",
            "산타의 선물을 테마로 한 빨간색 프레임", "#AA3843", 3)

        saveFrame(christmas, "Holy Night",
            "별이 빛나는 크리스마스 밤 프레임", "#202D4D", 4)

        saveFrame(christmas, "Gingerbread",
            "달콤한 진저브레드 쿠키 프레임", "#B88C64", 5)

        saveFrame(christmas, "Candy Cane",
            "크리스마스 지팡이 사탕 프레임", "#F8E9E4", 6)

        saveFrame(christmas, "Christmas Ribbon",
            "크리스마스 선물 리본 프레임", "#712F3A", 7)

        saveFrame(christmas, "White Christmas",
            "새하얀 크리스마스를 담은 프레임", "#EAE9E3", 8)

        println("네컷공방 초기 데이터 등록 완료")
        println("컬렉션: ${collectionRepository.findAll().size}개")
        println("프레임: ${frameRepository.findAll().size}개")
    }

    private fun saveFrame(
        collection: FrameCollection,
        name: String,
        description: String,
        backgroundColor: String,
        displayOrder: Int
    ) {
        frameRepository.save(
            Frame(
                collectionId = collection.id,
                name = name,
                description = description,
                imageUrl = null,
                backgroundColor = backgroundColor,
                photoCount = 4,
                displayOrder = displayOrder
            )
        )
    }
}